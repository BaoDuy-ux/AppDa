package com.example.dermascan.model

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector

data class User(
    val id: String,
    val name: String,
    val email: String,
    val password: String? = null,
    val verified: Boolean = true,
)

data class SkinMetrics(
    val acne: Int = 0,
    val wrinkles: Int = 0,
    val hydration: Int = 0,
    val texture: Int = 0,
    val pores: Int = 0,
    val spots: Int = 0,
) {
    fun radarLabels(): List<String> = listOf("Acne", "Wrinkles", "Hydration", "Texture", "Pores", "Spots")

    fun radarValues(): List<Float> = listOf(
        acne.toFloat(),
        wrinkles.toFloat(),
        hydration.toFloat(),
        texture.toFloat(),
        pores.toFloat(),
        spots.toFloat(),
    )
}

data class ConditionResult(
    val name: String,
    val severity: String,
    val confidence: Int,
)

data class ScanRecord(
    val id: String,
    val dateMillis: Long,
    val imageUri: String? = null,
    val type: String,
    val score: Int,
    val conditions: List<ConditionResult>,
    val recommendations: List<String>,
    val skinAge: Int? = null,
    val skinType: String? = null,
    val metrics: SkinMetrics? = null,
    val usedFallback: Boolean = false,
)

data class ChatMessage(
    val id: String,
    val text: String,
    val fromUser: Boolean,
    val timestampLabel: String,
)

data class Product(
    val id: Int,
    val name: String,
    val brand: String,
    val price: Double,
    val rating: Double,
    val reviews: Int,
    val category: String,
    val skinType: String,
    val benefits: List<String>,
)

data class AppNotification(
    val id: String,
    val title: String,
    val message: String,
    val time: String,
    val accent: Color,
    val icon: ImageVector,
    val read: Boolean = false,
    val type: String = "general",
)
