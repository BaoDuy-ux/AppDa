package com.example.dermascan.data.network

import okhttp3.MultipartBody
import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.Multipart
import retrofit2.http.POST
import retrofit2.http.PUT
import retrofit2.http.Part
import retrofit2.http.Path
import retrofit2.http.Query

interface BackendApi {
    @GET("api/auth/me")
    suspend fun getCurrentUserProfile(): BackendUserProfile

    @GET("api/scan/history")
    suspend fun getScanHistory(): BackendScanHistoryResponse

    @GET("api/scan/{scanId}")
    suspend fun getScan(@Path("scanId") scanId: String): BackendScanRecord

    @DELETE("api/scan/{scanId}")
    suspend fun deleteScan(@Path("scanId") scanId: String): BackendDeleteResponse

    @Multipart
    @POST("api/scan/analyze")
    suspend fun analyzeScan(
        @Part file: MultipartBody.Part,
    ): BackendScanRecord

    @GET("api/products")
    suspend fun getProducts(
        @Query("category") category: String? = null,
    ): BackendProductsResponse

    @POST("api/chat/message")
    suspend fun sendChatMessage(
        @Body body: BackendChatRequest,
    ): BackendChatResponse

    @POST("api/auth/profile")
    suspend fun updateProfile(
        @Body body: BackendProfileUpdateRequest,
    ): BackendUserProfile

    @GET("api/products/recommended")
    suspend fun getRecommendedProducts(): BackendRecommendedProductsResponse

    @GET("api/chat/history")
    suspend fun getChatHistory(): BackendChatHistoryResponse

    @GET("api/chat/{chatId}/messages")
    suspend fun getChatMessages(@Path("chatId") chatId: String): BackendChatMessagesResponse

    @GET("api/notifications")
    suspend fun getNotifications(): BackendNotificationsResponse

    @POST("api/notifications/read-all")
    suspend fun markAllNotificationsRead()

    @GET("api/auth/favorites")
    suspend fun getFavorites(): BackendFavoritesResponse

    @PUT("api/auth/favorites")
    suspend fun updateFavorites(@Body body: BackendFavoritesUpdateRequest): BackendFavoritesResponse

    @DELETE("api/auth/account")
    suspend fun deleteAccount(): BackendDeleteResponse
}
