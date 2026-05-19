package com.example.dermascan.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import java.io.ByteArrayOutputStream

fun compressImageForUpload(context: Context, uri: Uri, maxSide: Int = 1280, quality: Int = 82): ByteArray {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use {
        BitmapFactory.decodeStream(it, null, bounds)
    }

    val sampleSize = calculateInSampleSize(bounds.outWidth, bounds.outHeight, maxSide)
    val decodeOptions = BitmapFactory.Options().apply { inSampleSize = sampleSize }
    val bitmap = context.contentResolver.openInputStream(uri)?.use {
        BitmapFactory.decodeStream(it, null, decodeOptions)
    } ?: throw IllegalStateException("Unable to decode image")

    val scaled = scaleToMaxSide(bitmap, maxSide)
    if (scaled !== bitmap) {
        bitmap.recycle()
    }

    return ByteArrayOutputStream().use { stream ->
        scaled.compress(Bitmap.CompressFormat.JPEG, quality, stream)
        scaled.recycle()
        stream.toByteArray()
    }
}

private fun calculateInSampleSize(width: Int, height: Int, maxSide: Int): Int {
    var sampleSize = 1
    val longest = maxOf(width, height)
    while (longest / sampleSize > maxSide * 2) {
        sampleSize *= 2
    }
    return sampleSize
}

private fun scaleToMaxSide(source: Bitmap, maxSide: Int): Bitmap {
    val width = source.width
    val height = source.height
    val longest = maxOf(width, height)
    if (longest <= maxSide) {
        return source
    }
    val scale = maxSide.toFloat() / longest
    val targetWidth = (width * scale).toInt().coerceAtLeast(1)
    val targetHeight = (height * scale).toInt().coerceAtLeast(1)
    return Bitmap.createScaledBitmap(source, targetWidth, targetHeight, true)
}
