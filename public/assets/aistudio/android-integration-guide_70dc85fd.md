# Android guide: using the period chatbot API

This explains how an Android app talks to the backend: a **chat** endpoint (period questions) and a **food photo** endpoint (calorie estimate). The Kotlin snippets are examples to adapt. They were not compiled inside an Android project.

**Where things stand today**
- Both endpoints are deployed and tested against the live API (chat, and food with a real photo).
- The backend is in **open mode** (no login), for testing only. See section 2.
- The Firebase login mode is deployed but has **not yet been tested with a real Firebase token**. Bad tokens are rejected, which is confirmed. A valid token being accepted is not.

## Quick reference

| | |
|---|---|
| **Base address (current)** | `https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1` |
| **Chat** | `POST <base>/chat` |
| **Food photo** | `POST <base>/food` |
| **Content type** | `application/json` |
| **Identity header, open mode (now)** | `X-User-Id: <id>` |
| **Identity header, Firebase mode (later)** | `Authorization: Bearer <Firebase ID token>` |
| **Chat body → reply** | `{ "message", "conversation_id?" }` → `{ "conversation_id", "message_id", "reply", "request_id" }` |
| **Food body → reply** | `{ "image_base64", "media_type", "note?" }` → `{ "food_detected", "items", "total", "confidence", "notes", "disclaimer", "request_id" }` |
| **Typical response time** | Chat about 3 s, food about 5 s. The first request after a quiet period adds 2 to 3 s |
| **Limits (Firebase mode)** | Chat 30 per hour per user, food 10 per hour per user |
| **Limits (open mode, shared by everyone)** | Chat 200 per hour, food 60 per hour |
| **Region / AWS account** | us-east-1 / `199944500472` |

The address changes if the backend is redeployed. To print the current one (it ends in `/v1/chat`, so drop that part): `aws cloudformation describe-stacks --stack-name period-chatbot --profile JunaidFHA107 --region us-east-1 --query "Stacks[0].Outputs[0].OutputValue" --output text`

## 1. What you are calling

Two `POST` endpoints on one base address. Keep the base address in one place (for example a `BuildConfig` field) and build the two URLs from it:
```kotlin
val chatUrl = "$BASE_URL/chat"
val foodUrl = "$BASE_URL/food"
```
Both use the same identity header, the same error shape and the same timeouts.

## 2. Two modes: pick the one that matches the deployed backend

| | Open mode (testing, **now**) | Firebase mode (normal, **later**) |
|---|---|---|
| Who you are | You send `X-User-Id: <your id>` | You send `Authorization: Bearer <Firebase ID token>` |
| Safe for real users | **No.** Anyone with the URL can call it | Yes |
| Spending cap | Shared by everyone: 200 chat messages and 60 food photos per hour | Per user: 30 chat messages and 10 food photos per hour |

The request bodies and answers are the same in both modes. Only the identity header differs, so your code changes in one place when the backend goes back to Firebase mode.

Because open mode shares one cap across everyone, a request can get **429 even if this user has sent nothing**. Handle 429 the same way in both modes.

### Open mode (now)
- Send `X-User-Id` with letters, digits, `_` or `-`, up to 64 characters. Create one random id per install (a UUID works) and save it. If you send none, you are treated as `anonymous`.
- This id only keeps chats separate. Nothing proves who you are, so do not ship this to real users.

### Firebase mode (later)
- The app must use the Firebase project **`namcloudbackup`** (its `google-services.json` must come from that project). Tokens from any other project are rejected.
- Send the user's **ID token** (`getIdToken`), not an access token, as `Authorization: Bearer <token>`. Tokens last about an hour. Ask the Firebase SDK for a token before each request and it refreshes when needed.

## 3. Chat: request and response

**Request:**
```json
{ "conversation_id": "c_92b1ab33", "message": "Is a 35-day cycle normal?" }
```
- `message`: required, 1 to 2000 characters (leading and trailing spaces are trimmed).
- `conversation_id`: leave it **out** to start a new chat. Send the one you were given to continue that chat.
- Anything else in the body, including a `user_id`, is ignored. Identity comes only from the header.

**Success (200):**
```json
{ "conversation_id": "c_92b1ab33", "message_id": "m_7d33...", "reply": "Yes, a 35-day cycle ...", "request_id": "IlQY..." }
```
Save `conversation_id` with the chat on the device. Show `reply`. Keep `request_id`: it is what you quote when reporting a problem.

## 4. Errors (both endpoints)

Errors from the app look like `{"error": "...", "request_id": "..."}`.

| Code | Meaning | What the app should do |
|---|---|---|
| 400 | Bad `X-User-Id` (open mode) | Fix the id (a bug in the app) |
| 401 | No or invalid token (Firebase mode) | Refresh the token, or ask the user to sign in. This one comes from the gateway as `{"message":"Unauthorized"}`, not the shape above |
| 404 | Chat only: unknown `conversation_id`, or it belongs to someone else | Drop the saved id and start a new chat |
| 422 | Chat: empty or over 2000 characters. Food: bad photo (see section 7) | Check the input before sending. For food, the `error` text says why |
| 429 | Hourly limit reached | Read the `Retry-After` header (seconds) and disable the button until then. **Write your own message**: the server text says "messages", which is wrong for food |
| 503 | The assistant is temporarily unavailable | Offer "Try again". Nothing is saved, so a retry is safe. For food, a photo that is corrupt or over 8000 px also gives 503 and retrying will not help, so shrink and re-encode it |
| 500 | Unexpected server error | Show a generic error and keep `request_id` |
| 413, or 500 **without** `request_id` | Food only: the request body is too big for AWS | Treat as "photo too large" (section 7) |

## 5. Example (Kotlin, OkHttp)

Add to `app/build.gradle`:
```kotlin
implementation("com.squareup.okhttp3:okhttp:4.12.0")
```
and `<uses-permission android:name="android.permission.INTERNET" />` in the manifest.

One shared client and a result type for chat:
```kotlin
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

// Replies take about 3 to 5 s, up to ~8 s after a quiet period. Allow much more than OkHttp's 10 s default.
val apiClient: OkHttpClient = OkHttpClient.Builder()
    .callTimeout(35, TimeUnit.SECONDS)
    .readTimeout(35, TimeUnit.SECONDS)
    .build()

typealias Identity = suspend () -> Map<String, String>

private fun Request.Builder.withIdentity(headers: Map<String, String>) =
    apply { headers.forEach { (k, v) -> header(k, v) } }

sealed interface ChatResult {
    data class Reply(val conversationId: String, val text: String, val requestId: String) : ChatResult
    data class RateLimited(val retryAfterSeconds: Long) : ChatResult
    object ConversationGone : ChatResult
    object Unavailable : ChatResult
    data class Failed(val code: Int, val requestId: String?) : ChatResult
}

class ChatApi(private val url: String, private val identity: Identity, private val http: OkHttpClient = apiClient) {
    suspend fun send(message: String, conversationId: String?): ChatResult = withContext(Dispatchers.IO) {
        val body = JSONObject().put("message", message)
        if (conversationId != null) body.put("conversation_id", conversationId)

        val request = Request.Builder()
            .url(url)
            .post(body.toString().toRequestBody("application/json".toMediaType()))
            .withIdentity(identity())
            .build()

        http.newCall(request).execute().use { resp ->
            val json = runCatching { JSONObject(resp.body?.string().orEmpty()) }.getOrNull()
            when (resp.code) {
                200 -> ChatResult.Reply(
                    json!!.getString("conversation_id"),
                    json.getString("reply"),
                    json.getString("request_id"),
                )
                404 -> ChatResult.ConversationGone
                429 -> ChatResult.RateLimited(resp.header("Retry-After")?.toLongOrNull() ?: 60)
                503 -> ChatResult.Unavailable
                else -> ChatResult.Failed(resp.code, json?.optString("request_id"))
            }
        }
    }
}
```

Identity for each mode (pass it as the `identity` argument):
```kotlin
// Open mode (now): one stable id per install.
val installId = prefs.getString("install_id", null)
    ?: UUID.randomUUID().toString().also { prefs.edit().putString("install_id", it).apply() }
val openIdentity: Identity = { mapOf("X-User-Id" to installId) }

// Firebase mode (later): add firebase-auth and kotlinx-coroutines-play-services (for await()).
// getIdToken(false) returns a cached token and refreshes it when it is close to expiring.
val firebaseIdentity: Identity = {
    val token = FirebaseAuth.getInstance().currentUser!!.getIdToken(false).await().token!!
    mapOf("Authorization" to "Bearer $token")
}
```

Calling chat from a ViewModel:
```kotlin
val chat = ChatApi(chatUrl, openIdentity)

viewModelScope.launch {
    when (val r = chat.send(userText, savedConversationId)) {
        is ChatResult.Reply -> { savedConversationId = r.conversationId; showBotMessage(r.text) }
        is ChatResult.RateLimited -> showLimit(r.retryAfterSeconds)
        ChatResult.ConversationGone -> { savedConversationId = null; showStartNewChat() }
        ChatResult.Unavailable -> showRetry()
        is ChatResult.Failed -> showError("Something went wrong (ref ${r.requestId})")
    }
}
```
The food client is in section 7.

## 6. Chat screen behaviour that matches the backend

- **Disable Send while a request is running.** Two messages sent at the same time to one chat can arrive out of order.
- **Show a "typing" indicator.** Replies take about 3 seconds, more after a quiet period. Do not shorten the timeout below about 30 seconds.
- **Limit input to 2000 characters** in the text field, so users never see a 422.
- **New chat button:** forget the saved `conversation_id`. The next message starts a fresh conversation.
- **The server remembers the last 10 messages** of a chat and uses them as context. There is no endpoint yet that returns past messages, so keep the chat history you show in the app on the device.
- **Chats expire on the server after 90 days.** An old `conversation_id` then returns 404. Handle it as "start a new chat".
- **Do not retry automatically on 429.** Wait for the `Retry-After` time.
- **The bot stays on period topics.** An off-topic question gets a polite refusal as a normal 200 reply. It is not an error, so just show it.
- **Medical disclaimer:** the bot never diagnoses and points to a doctor for warning signs. Add a short line in the UI such as "General information only, not medical advice."

## 7. Food photo calories (`POST <base>/food`)

The user takes a photo of a meal, the backend returns an estimate. Same identity header and error shape as chat.

**Request:**
```json
{ "image_base64": "<base64 of a JPEG>", "media_type": "image/jpeg", "note": "2 slices, no oil" }
```
- `media_type`: exactly `image/jpeg`, `image/png` or `image/webp`. Write it exactly like that: `image/jpg` or capital letters give 422. It must also match the real file bytes.
- `note`: optional, up to 200 characters. Use it for portion size or ingredients. **It makes the estimate noticeably better** (see below).
- The decoded image must be **at most 3.5 MB**. Shrink it first (below): a phone photo is often 3 to 8 MB.

**Response (200)**, from a real test of a plate of raw beef shank slices sent with the note "3 raw beef shank slices, about 250 g each, bone in":
```json
{
  "request_id": "IlQY...",
  "food_detected": true,
  "items": [
    { "name": "Raw beef shank slices, meat and connective tissue (bone removed)",
      "portion": "3 slices, about 250 g each including bone (about 550 g meat)",
      "calories_low": 500, "calories_best": 650, "calories_high": 820 },
    { "name": "Marrow and bone (marrow in centre)", "portion": "about 200 g bone with marrow",
      "calories_low": 10, "calories_best": 30, "calories_high": 60 }
  ],
  "total": { "low": 510, "best": 680, "high": 880 },
  "confidence": "medium",
  "notes": "The biggest uncertainty is how much fat and connective tissue is in the meat and how much of each slice's weight is bone, which changes the total noticeably.",
  "disclaimer": "Estimate only. Real calories vary with ingredients and portion size. Not medical or dietary advice."
}
```
- `items`: 1 to 10 entries. Names and portions can be long (up to 80 characters each), so let them wrap. The server adds up `total`; it never trusts a total from the model.
- `confidence` is `"low"`, `"medium"` or `"high"`. `notes` is one sentence (up to 300 characters) about the biggest uncertainty. Show it as plain text and do not parse it.
- **Not food:** you still get 200 with `"food_detected": false`, `"items": []`, a total of zeros and an explanation in `notes`. Show that as "I couldn't see any food in this photo", not as 0 calories.
- **Raw ingredients are estimated as raw.** A photo of uncooked meat gets raw calories, not cooked-dish calories.
- **Expect rough numbers.** The same photo with no note gave 350 / 500 / 700 kcal at `"low"` confidence. With the portion note it gave 510 / 680 / 880 kcal at `"medium"`. Plan on errors of 30% or more when the user adds no note.

**Errors:**
- **422:** bad photo. The `error` text says why: empty, not valid base64, unsupported type, bytes do not match the declared type, or too large (over 3.5 MB decoded). A note over 200 characters is also 422.
- **429:** food limit reached. Read `Retry-After`. Food has its **own limit**, separate from chat, so food does not use up chat messages.
- **503:** try again. This is also what you get for a photo that is corrupt or over 8000 px on a side. Retrying the same file will not help, so re-encode it.
- **Too big for AWS (413, or 500 without a `request_id`):** AWS rejects a request body above about 6 MB before the backend sees it (roughly a 4.4 MB photo after base64). You get a plain gateway error such as `{"message": ...}`. Treat it as "photo too large". Better, check `base64String.length` before sending and re-compress if it is over 5,000,000 characters.

**Shrink and encode the photo** (about 1280 px on the long side, JPEG quality 80, is usually 200 to 500 KB; the test photo was 350 KB and became 245 KB):
```kotlin
import android.graphics.Bitmap
import android.util.Base64
import java.io.ByteArrayOutputStream

fun Bitmap.toFoodBase64(maxSide: Int = 1280, quality: Int = 80): String {
    val scale = minOf(1f, maxSide / maxOf(width, height).toFloat())
    val small = if (scale < 1f)
        Bitmap.createScaledBitmap(this, (width * scale).toInt(), (height * scale).toInt(), true)
    else this
    val out = ByteArrayOutputStream()
    small.compress(Bitmap.CompressFormat.JPEG, quality, out)
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
}
```
Decode the photo at reduced size instead of loading it at full resolution, or low-end phones can run out of memory on a 12 to 50 megapixel image:
```kotlin
import android.graphics.BitmapFactory
import java.io.File

fun decodeForFood(file: File, maxSide: Int = 1280): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.path, bounds)
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
    return BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample })!!
}
```
Then call `toFoodBase64()` on that bitmap. Use `NO_WRAP`. Photos taken with the camera can carry a rotation flag, so apply the EXIF rotation to the bitmap first (for example with `ExifInterface`) or the model may see the meal sideways.

**The food client** (uses `apiClient`, `Identity` and `withIdentity` from section 5):
```kotlin
data class FoodItem(val name: String, val portion: String, val low: Int, val best: Int, val high: Int)

data class FoodEstimate(
    val foodDetected: Boolean,
    val items: List<FoodItem>,
    val totalLow: Int, val totalBest: Int, val totalHigh: Int,
    val confidence: String,
    val notes: String,
    val disclaimer: String,
    val requestId: String,
)

sealed interface FoodResult {
    data class Estimate(val value: FoodEstimate) : FoodResult
    data class InvalidPhoto(val reason: String) : FoodResult          // 422: show the reason
    object PhotoTooLarge : FoodResult                                  // gateway 413 / 500 without request_id
    data class RateLimited(val retryAfterSeconds: Long) : FoodResult
    object Unavailable : FoodResult                                    // 503
    data class Failed(val code: Int, val requestId: String?) : FoodResult
}

class FoodApi(private val url: String, private val identity: Identity, private val http: OkHttpClient = apiClient) {
    suspend fun estimate(imageBase64: String, note: String?): FoodResult = withContext(Dispatchers.IO) {
        val body = JSONObject()
            .put("image_base64", imageBase64)
            .put("media_type", "image/jpeg")
        if (!note.isNullOrBlank()) body.put("note", note.trim().take(200))

        val request = Request.Builder()
            .url(url)
            .post(body.toString().toRequestBody("application/json".toMediaType()))
            .withIdentity(identity())
            .build()

        http.newCall(request).execute().use { resp ->
            val json = runCatching { JSONObject(resp.body?.string().orEmpty()) }.getOrNull()
            when {
                resp.code == 200 && json != null -> FoodResult.Estimate(parseFood(json))
                resp.code == 422 -> FoodResult.InvalidPhoto(json?.optString("error") ?: "invalid photo")
                resp.code == 413 -> FoodResult.PhotoTooLarge
                resp.code == 500 && json?.has("request_id") != true -> FoodResult.PhotoTooLarge
                resp.code == 429 -> FoodResult.RateLimited(resp.header("Retry-After")?.toLongOrNull() ?: 60)
                resp.code == 503 -> FoodResult.Unavailable
                else -> FoodResult.Failed(resp.code, json?.optString("request_id"))
            }
        }
    }

    private fun parseFood(j: JSONObject): FoodEstimate {
        val items = j.getJSONArray("items")
        val total = j.getJSONObject("total")
        return FoodEstimate(
            foodDetected = j.getBoolean("food_detected"),
            items = (0 until items.length()).map {
                val i = items.getJSONObject(it)
                FoodItem(
                    i.getString("name"), i.getString("portion"),
                    i.getInt("calories_low"), i.getInt("calories_best"), i.getInt("calories_high"),
                )
            },
            totalLow = total.getInt("low"), totalBest = total.getInt("best"), totalHigh = total.getInt("high"),
            confidence = j.getString("confidence"),
            notes = j.optString("notes", ""),
            disclaimer = j.getString("disclaimer"),
            requestId = j.getString("request_id"),
        )
    }
}
```

Calling it from a ViewModel:
```kotlin
val food = FoodApi(foodUrl, openIdentity)

viewModelScope.launch {
    val bitmap = decodeForFood(photoFile)
    when (val r = food.estimate(bitmap.toFoodBase64(), noteText)) {
        is FoodResult.Estimate -> showFood(r.value)
        is FoodResult.InvalidPhoto -> showError("This photo can't be used: ${r.reason}")
        FoodResult.PhotoTooLarge -> showError("That photo is too large. Try a smaller one.")
        is FoodResult.RateLimited -> showFoodLimit(r.retryAfterSeconds)
        FoodResult.Unavailable -> showRetry()
        is FoodResult.Failed -> showError("Something went wrong (ref ${r.requestId})")
    }
}
```

**What to show the user**
- Lead with the range, for example "About 680 kcal (510 to 880)", with the items underneath.
- Always show the `disclaimer` text near the result.
- Show the `confidence`. If it is `"low"`, suggest adding a note about portion size and trying again.
- Put a note field on the photo screen with a hint such as "Portion size or ingredients (optional)". It is the cheapest way to get a better estimate.
- Show a progress indicator for about 5 seconds, longer after a quiet period.
- The photo is not stored on the server and nothing about it is saved. If you want a meal history, keep it on the device for now.

## 8. Test the API without the app

```bash
curl -X POST https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1/chat \
  -H 'content-type: application/json' -H 'X-User-Id: tester1' \
  -d '{"message":"Is a 35-day cycle normal?"}'
```
In Firebase mode, replace the `X-User-Id` header with `-H "Authorization: Bearer <ID token>"`.

Food photo from the command line (the JSON goes through a file, because a real photo is too long for a single command-line argument):
```bash
printf '{"image_base64":"%s","media_type":"image/jpeg","note":"1 plate"}' \
  "$(base64 < meal.jpg | tr -d '\n')" > body.json
curl -X POST https://0sez8z2d1a.execute-api.us-east-1.amazonaws.com/v1/food \
  -H 'content-type: application/json' -H 'X-User-Id: tester1' \
  --data-binary @body.json
```
Use a photo under about 3 MB, or shrink it first (on a Mac: `sips -Z 1280 meal.jpg --out small.jpg`).

## 9. What the backend does not do yet

- No endpoint returns past chat messages or past meals. Keep history on the device.
- Meal photos and results are not stored on the server.
- No streaming: you get the whole reply at once.
- Firebase login mode has not been tested with a real token (see the top of this guide).

## 10. Checklist before release

- [ ] The backend is deployed with `AuthMode=firebase` (see the main README) and a real Firebase token has been tested against it.
- [ ] The app's Firebase project is `namcloudbackup` and users sign in before chatting.
- [ ] The app sends the Firebase **ID token**, not `X-User-Id`.
- [ ] Photos are decoded at reduced size, shrunk to under 3.5 MB (about 1280 px JPEG), EXIF-rotated and sent as `NO_WRAP` base64 with `media_type` exactly `image/jpeg`.
- [ ] The base URL comes from a build config, not typed into several files.
- [ ] 429, 503, 404, 422, "photo too large" and offline errors show friendly messages. The 429 text is your own, not the server's.
- [ ] The chat screen shows a not-medical-advice line, and the food result always shows the disclaimer and the calorie range.
- [ ] The food screen has an optional note field.
