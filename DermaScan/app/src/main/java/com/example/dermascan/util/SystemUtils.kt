package com.example.dermascan.util

import android.content.Context
import android.content.Intent
import android.net.Uri
import com.example.dermascan.model.Product
import com.example.dermascan.model.ScanRecord

fun shareScanReport(context: Context, scan: ScanRecord, isVi: Boolean) {
    val conditionsText = scan.conditions.joinToString("\n") { "- ${it.name}: ${it.severity} (${it.confidence}%)" }
    val recommendationsText = scan.recommendations.joinToString("\n") { "- $it" }
    val metrics = scan.metrics
    val metricsText = if (metrics != null) {
        "Acne ${metrics.acne}% | Wrinkles ${metrics.wrinkles}% | Hydration ${metrics.hydration}%"
    } else {
        ""
    }

    val text = if (isVi) {
        """
        Báo cáo DermaScan
        Ngày: ${formatDate(scan.dateMillis)}
        Điểm da: ${scan.score}/100
        Tuổi da ước tính: ${scan.skinAge ?: "N/A"}
        Loại da: ${scan.skinType ?: "N/A"}
        $metricsText

        Tình trạng:
        $conditionsText

        Lời khuyên:
        $recommendationsText
        """.trimIndent()
    } else {
        """
        DermaScan Report
        Date: ${formatDate(scan.dateMillis)}
        Skin score: ${scan.score}/100
        Estimated skin age: ${scan.skinAge ?: "N/A"}
        Skin type: ${scan.skinType ?: "N/A"}
        $metricsText

        Conditions:
        $conditionsText

        Recommendations:
        $recommendationsText
        """.trimIndent()
    }

    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, if (isVi) "Báo cáo da DermaScan" else "DermaScan Skin Report")
        putExtra(Intent.EXTRA_TEXT, text)
    }
    context.startActivity(Intent.createChooser(intent, if (isVi) "Chia sẻ báo cáo" else "Share report"))
}

fun openSupportEmail(context: Context, userEmail: String?) {
    val intent = Intent(Intent.ACTION_SENDTO).apply {
        data = Uri.parse("mailto:support@dermascan.app")
        putExtra(Intent.EXTRA_SUBJECT, "DermaScan Support")
        if (!userEmail.isNullOrBlank()) {
            putExtra(Intent.EXTRA_TEXT, "Account: $userEmail\n\n")
        }
    }
    context.startActivity(Intent.createChooser(intent, "Support"))
}

fun openProductSearch(context: Context, product: Product) {
    val query = Uri.encode("${product.brand} ${product.name} skincare buy")
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=$query"))
    context.startActivity(intent)
}

fun openDermatologistFinder(context: Context, isVi: Boolean) {
    val query = Uri.encode(if (isVi) "phòng khám da liễu gần tôi" else "dermatologist near me")
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/search/?api=1&query=$query"))
    context.startActivity(intent)
}

fun clearAppCache(context: Context): Boolean {
    return try {
        context.cacheDir?.deleteRecursively()
        context.externalCacheDir?.deleteRecursively()
        context.codeCacheDir?.deleteRecursively()
        true
    } catch (_: Exception) {
        false
    }
}

fun formatRelativeTime(timestamp: Long, isVi: Boolean): String {
    val diff = System.currentTimeMillis() - timestamp
    val minutes = diff / (60 * 1000)
    val hours = diff / (60 * 60 * 1000)
    val days = diff / (24 * 60 * 60 * 1000)

    return when {
        minutes < 1 -> if (isVi) "Vừa xong" else "Just now"
        minutes < 60 -> if (isVi) "$minutes phút trước" else "$minutes min ago"
        hours < 24 -> if (isVi) "$hours giờ trước" else "$hours hr ago"
        days < 7 -> if (isVi) "$days ngày trước" else "$days days ago"
        else -> formatDate(timestamp)
    }
}
