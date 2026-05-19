package com.example.dermascan.data

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.example.dermascan.data.network.BackendRepository
import com.example.dermascan.data.repository.AuthRepository
import com.example.dermascan.model.AppNotification
import com.example.dermascan.model.ChatMessage
import com.example.dermascan.model.Product
import com.example.dermascan.model.ScanRecord
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class DermascanAppState(context: Context) {
    private val prefs = context.getSharedPreferences("dermascan_prefs_v8", Context.MODE_PRIVATE)
    private val authRepository = AuthRepository()
    private val backendRepository = BackendRepository(context)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    var firebaseUser by mutableStateOf<FirebaseUser?>(authRepository.currentUser)
        private set

    var hasSeenOnboarding by mutableStateOf(prefs.getBoolean("has_seen_onboarding", false))
        private set

    var cameraGranted by mutableStateOf(prefs.getBoolean("camera_granted", false))
        private set

    var notificationsEnabled by mutableStateOf(prefs.getBoolean("notifications_enabled", false))
        private set

    var locationGranted by mutableStateOf(prefs.getBoolean("location_granted", false))
        private set

    var darkMode by mutableStateOf(prefs.getBoolean("dark_mode", false))
        private set

    var language by mutableStateOf(prefs.getString("language", "vi") ?: "vi")
        private set

    var backendUserName by mutableStateOf<String?>(null)
        private set

    var backendUserEmail by mutableStateOf<String?>(null)
        private set

    var backendSkinType by mutableStateOf<String?>(null)
        private set

    var loadingScanHistory by mutableStateOf(false)
        private set

    var scanErrorMessage by mutableStateOf<String?>(null)
        private set

    var loadingProducts by mutableStateOf(false)
        private set

    var productsErrorMessage by mutableStateOf<String?>(null)
        private set

    var loadingNotifications by mutableStateOf(false)
        private set

    val scanHistory = mutableStateListOf<ScanRecord>()
    val products = mutableStateListOf<Product>()
    val favoriteProductIds = mutableStateListOf<Int>()
    val notifications = mutableStateListOf<AppNotification>()
    val recommendedProducts = mutableStateListOf<Product>()

    val isAuthenticated: Boolean get() = firebaseUser != null

    init {
        com.google.firebase.auth.FirebaseAuth.getInstance().addAuthStateListener { auth ->
            firebaseUser = auth.currentUser
            if (firebaseUser != null) {
                scope.launch { loadUserData() }
            } else {
                clearUserSession()
            }
        }
    }

    private fun clearUserSession() {
        scanHistory.clear()
        products.clear()
        recommendedProducts.clear()
        notifications.clear()
        favoriteProductIds.clear()
        backendUserName = null
        backendUserEmail = null
        backendSkinType = null
    }

    suspend fun loadUserData() {
        loadingScanHistory = true
        scanErrorMessage = null
        try {
            val profile = backendRepository.getCurrentUserProfile()
            backendUserName = profile.name
            backendUserEmail = profile.email
            backendSkinType = profile.skinType

            val scans = backendRepository.getScanHistory()
            scanHistory.clear()
            scanHistory.addAll(scans)

            val backendProducts = backendRepository.getProducts()
            products.clear()
            products.addAll(backendProducts)

            val recProducts = try {
                backendRepository.getRecommendedProducts()
            } catch (_: Exception) {
                emptyList()
            }
            recommendedProducts.clear()
            recommendedProducts.addAll(recProducts)

            favoriteProductIds.clear()
            favoriteProductIds.addAll(profile.favoriteProductIds ?: backendRepository.getFavoriteProductIds())

            loadNotifications()
        } catch (error: Exception) {
            scanErrorMessage = error.message
        } finally {
            loadingScanHistory = false
        }
    }

    suspend fun loadNotifications() {
        loadingNotifications = true
        try {
            val items = backendRepository.getNotifications(language == "vi")
            notifications.clear()
            notifications.addAll(items)
        } catch (_: Exception) {
            // Keep existing notifications if refresh fails.
        } finally {
            loadingNotifications = false
        }
    }

    suspend fun ensureScanLoaded(scanId: String): ScanRecord? {
        scanHistory.firstOrNull { it.id == scanId }?.let { return it }
        return try {
            val scan = backendRepository.getScan(scanId)
            scanHistory.removeAll { it.id == scan.id }
            scanHistory.add(scan)
            scan
        } catch (_: Exception) {
            null
        }
    }

    fun finishOnboarding() {
        hasSeenOnboarding = true
        prefs.edit().putBoolean("has_seen_onboarding", true).apply()
    }

    fun setPermission(permissionId: String, granted: Boolean) {
        when (permissionId) {
            "camera" -> {
                cameraGranted = granted
                prefs.edit().putBoolean("camera_granted", granted).apply()
            }
            "notifications" -> {
                notificationsEnabled = granted
                prefs.edit().putBoolean("notifications_enabled", granted).apply()
            }
            "location" -> {
                locationGranted = granted
                prefs.edit().putBoolean("location_granted", granted).apply()
            }
        }
    }

    suspend fun markAllNotificationsRead() {
        backendRepository.markAllNotificationsRead()
        val updated = notifications.map { it.copy(read = true) }
        notifications.clear()
        notifications.addAll(updated)
    }

    fun toggleNotificationsEnabled(value: Boolean) {
        notificationsEnabled = value
        prefs.edit().putBoolean("notifications_enabled", value).apply()
    }

    fun toggleFavorite(productId: Int) {
        if (favoriteProductIds.contains(productId)) {
            favoriteProductIds.remove(productId)
        } else {
            favoriteProductIds.add(productId)
        }
        scope.launch {
            try {
                backendRepository.updateFavoriteProductIds(favoriteProductIds.toList())
            } catch (_: Exception) {
                // Revert on failure
                if (favoriteProductIds.contains(productId)) {
                    favoriteProductIds.remove(productId)
                } else {
                    favoriteProductIds.add(productId)
                }
            }
        }
    }

    suspend fun analyzeScan(imageUri: String?): ScanRecord {
        require(!imageUri.isNullOrBlank()) { "Image is required for analysis" }
        val record = backendRepository.analyzeScan(imageUri).let { backendRecord ->
            if (backendRecord.imageUri.isNullOrBlank()) {
                backendRecord.copy(imageUri = imageUri)
            } else {
                backendRecord
            }
        }
        scanHistory.removeAll { it.id == record.id }
        scanHistory.add(0, record)
        loadNotifications()
        return record
    }

    suspend fun deleteScan(scanId: String) {
        backendRepository.deleteScan(scanId)
        scanHistory.removeAll { it.id == scanId }
    }

    suspend fun loadProducts(category: String? = null) {
        loadingProducts = true
        productsErrorMessage = null
        try {
            val backendProducts = backendRepository.getProducts(category)
            products.clear()
            products.addAll(backendProducts)
        } catch (error: Exception) {
            productsErrorMessage = error.message
        } finally {
            loadingProducts = false
        }
    }

    suspend fun sendChatMessage(message: String, chatId: String? = null): Pair<String, ChatMessage> {
        val result = backendRepository.sendChatMessage(message, chatId)
        loadNotifications()
        return result
    }

    suspend fun loadLatestChatMessages(): Pair<String, List<ChatMessage>>? {
        val chatId = backendRepository.getLatestChatId() ?: return null
        val messages = backendRepository.getChatMessages(chatId)
        return chatId to messages
    }

    suspend fun updateProfile(name: String, skinType: String? = null) {
        val profile = backendRepository.updateProfile(name = name, skinType = skinType)
        backendUserName = profile.name
        if (!skinType.isNullOrBlank()) {
            backendSkinType = skinType
        }
    }

    suspend fun deleteAccount() {
        backendRepository.deleteAccount()
        authRepository.logout()
        clearUserSession()
    }

    fun logout() {
        authRepository.logout()
    }

    fun toggleDarkMode(value: Boolean) {
        darkMode = value
        prefs.edit().putBoolean("dark_mode", value).apply()
    }

    fun setAppLanguage(langCode: String) {
        language = langCode
        prefs.edit().putString("language", langCode).apply()
        if (isAuthenticated) {
            scope.launch { loadNotifications() }
        }
    }

    fun getAuthRepo() = authRepository

    fun latestScan(): ScanRecord? = scanHistory.maxByOrNull { it.dateMillis }
}
