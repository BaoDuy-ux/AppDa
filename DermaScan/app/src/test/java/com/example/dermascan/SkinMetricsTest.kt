package com.example.dermascan

import com.example.dermascan.model.SkinMetrics
import org.junit.Assert.assertEquals
import org.junit.Test

class SkinMetricsTest {
    @Test
    fun radarValues_followFieldOrder() {
        val metrics = SkinMetrics(acne = 10, wrinkles = 20, hydration = 30, texture = 40, pores = 50, spots = 60)
        assertEquals(listOf(10f, 20f, 30f, 40f, 50f, 60f), metrics.radarValues())
    }

    @Test
    fun calculateScanStreak_countsConsecutiveDays() {
        val day = 24L * 60 * 60 * 1000
        val today = System.currentTimeMillis()
        val scans = listOf(
            com.example.dermascan.model.ScanRecord(
                id = "1",
                dateMillis = today,
                type = "Facial Skin Analysis",
                score = 80,
                conditions = emptyList(),
                recommendations = emptyList(),
            ),
            com.example.dermascan.model.ScanRecord(
                id = "2",
                dateMillis = today - day,
                type = "Facial Skin Analysis",
                score = 75,
                conditions = emptyList(),
                recommendations = emptyList(),
            ),
        )
        val streak = com.example.dermascan.util.calculateScanStreak(scans)
        assertEquals(2, streak)
    }
}
