package com.example.dermascan.data.network

import android.content.Context
import android.net.Uri
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.ui.graphics.Color
import com.example.dermascan.BuildConfig
import com.example.dermascan.model.AppNotification
import com.example.dermascan.model.ChatMessage
import com.example.dermascan.model.ConditionResult
import com.example.dermascan.model.Product
import com.example.dermascan.model.ScanRecord
import com.example.dermascan.model.SkinMetrics
import com.example.dermascan.ui.theme.Blue
import com.example.dermascan.ui.theme.Green
import com.example.dermascan.ui.theme.Pink
import com.example.dermascan.ui.theme.Purple
import com.example.dermascan.ui.theme.Teal
import com.example.dermascan.util.compressImageForUpload
import com.example.dermascan.util.formatRelativeTime
import com.google.android.gms.tasks.Tasks
import com.google.firebase.auth.FirebaseAuth
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

class BackendRepository(
    private val context: Context,
) {
    private val auth = FirebaseAuth.getInstance()

    private val api: BackendApi by lazy {
        val clientBuilder = OkHttpClient.Builder()
            .addInterceptor { chain ->
                val user = auth.currentUser ?: throw IOException("Missing Firebase user")
                val token = Tasks.await(user.getIdToken(false)).token
                    ?: throw IOException("Missing Firebase ID token")
                val request = chain.request().newBuilder()
                    .addHeader("Authorization", "Bearer $token")
                    .build()
                chain.proceed(request)
            }

        clientBuilder
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(180, TimeUnit.SECONDS)
            .writeTimeout(180, TimeUnit.SECONDS)
            .callTimeout(180, TimeUnit.SECONDS)

        if (BuildConfig.DEBUG) {
            val logging = HttpLoggingInterceptor().apply {
                level = HttpLoggingInterceptor.Level.BODY
            }
            clientBuilder.addInterceptor(logging)
        }

        Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL)
            .client(clientBuilder.build())
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(BackendApi::class.java)
    }

    suspend fun getCurrentUserProfile(): BackendUserProfile = api.getCurrentUserProfile()

    suspend fun getScanHistory(): List<ScanRecord> = api.getScanHistory().scans.map { it.toScanRecord() }

    suspend fun getScan(scanId: String): ScanRecord = api.getScan(scanId).toScanRecord()

    suspend fun deleteScan(scanId: String) {
        api.deleteScan(scanId)
    }

    suspend fun analyzeScan(imageUri: String): ScanRecord = withContext(Dispatchers.IO) {
        val uri = Uri.parse(imageUri)
        val contentResolver = context.contentResolver
        val bytes = compressImageForUpload(context, uri)
        val mimeType = "image/jpeg"
        val requestBody = bytes.toRequestBody(mimeType.toMediaTypeOrNull())
        val part = MultipartBody.Part.createFormData("file", "scan_image.jpg", requestBody)

        try {
            api.analyzeScan(part).toScanRecord()
        } catch (e: SocketTimeoutException) {
            throw IOException(
                "Analysis timed out. AI can take up to 2 minutes—ensure the backend is running and try again.",
            )
        } catch (e: ConnectException) {
            throw IOException(
                "Cannot reach the backend. Start the server (npm run dev) and check API_BASE_URL for your device/emulator.",
            )
        } catch (e: IOException) {
            throw e
        } catch (e: Exception) {
            throw IOException("Server error: ${e.localizedMessage ?: "unknown"}")
        }
    }

    suspend fun getProducts(category: String? = null): List<Product> {
        return api.getProducts(category = category).products.map { it.toProduct() }
    }

    suspend fun sendChatMessage(message: String, chatId: String? = null): Pair<String, ChatMessage> {
        val response = api.sendChatMessage(
            BackendChatRequest(
                message = message,
                chat_id = chatId,
            ),
        )
        return response.chat_id to response.reply.toChatMessage()
    }

    suspend fun updateProfile(name: String? = null, skinType: String? = null): BackendUserProfile {
        return api.updateProfile(BackendProfileUpdateRequest(name = name, skinType = skinType))
    }

    suspend fun getRecommendedProducts(): List<Product> {
        return api.getRecommendedProducts().products.map { it.toProduct() }
    }

    suspend fun getLatestChatId(): String? {
        val history = api.getChatHistory()
        return history.chats.firstOrNull()?.chatId
    }

    suspend fun getChatMessages(chatId: String): List<ChatMessage> {
        return api.getChatMessages(chatId).messages.map { it.toChatMessage() }
    }

    suspend fun getNotifications(isVi: Boolean): List<AppNotification> {
        return api.getNotifications().notifications.map { it.toAppNotification(isVi) }
    }

    suspend fun markAllNotificationsRead() {
        api.markAllNotificationsRead()
    }

    suspend fun getFavoriteProductIds(): List<Int> {
        return api.getFavorites().favoriteProductIds
    }

    suspend fun updateFavoriteProductIds(ids: List<Int>) {
        api.updateFavorites(BackendFavoritesUpdateRequest(favoriteProductIds = ids))
    }

    suspend fun deleteAccount() {
        api.deleteAccount()
    }

    private fun BackendProduct.toProduct(): Product {
        return Product(
            id = id,
            name = name,
            brand = brand,
            price = price,
            rating = rating,
            reviews = reviews,
            category = category,
            skinType = skinType,
            benefits = benefits,
        )
    }

    private fun BackendScanRecord.toScanRecord(): ScanRecord {
        return ScanRecord(
            id = id,
            dateMillis = dateMillis,
            imageUri = imageUrl,
            type = type,
            score = score,
            conditions = conditions.map {
                ConditionResult(
                    name = it.name,
                    severity = it.severity,
                    confidence = it.confidence,
                )
            },
            recommendations = recommendations,
            skinAge = skinAge,
            skinType = skinType,
            metrics = metrics?.toSkinMetrics(),
            usedFallback = usedFallback == true,
        )
    }

    private fun BackendSkinMetrics.toSkinMetrics(): SkinMetrics {
        return SkinMetrics(
            acne = acne ?: 0,
            wrinkles = wrinkles ?: 0,
            hydration = hydration ?: 0,
            texture = texture ?: 0,
            pores = pores ?: 0,
            spots = spots ?: 0,
        )
    }

    private fun BackendChatMessage.toChatMessage(): ChatMessage {
        return ChatMessage(
            id = id,
            text = text,
            fromUser = fromUser,
            timestampLabel = SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date(timestamp)),
        )
    }

    private fun BackendNotification.toAppNotification(isVi: Boolean): AppNotification {
        val (icon, accent) = when (type) {
            "scan_complete" -> Icons.Default.CameraAlt to Teal
            "product_recommendation" -> Icons.Default.ShoppingCart to Purple
            "chat_reply" -> Icons.AutoMirrored.Filled.Chat to Pink
            else -> Icons.Default.Notifications to Blue
        }

        return AppNotification(
            id = id,
            title = title,
            message = message,
            time = formatRelativeTime(createdAt, isVi),
            accent = accent,
            icon = icon,
            read = read,
            type = type ?: "general",
        )
    }
}
