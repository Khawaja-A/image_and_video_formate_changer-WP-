=== Khawaja Image & Video Format Converter ===
Contributors: khawaja-a
Tags: image converter, video converter, webp, watermark, media
Requires at least: 6.0
Tested up to: 7.0
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Convert images and videos in the visitor's browser with optional text or logo watermarks for images.

== Description ==

Khawaja Image & Video Format Converter adds a client-side media converter to WordPress.

Use the shortcode:

`[khawaja_media_converter]`

Features:

* Convert images to WebP, JPEG, PNG, and AVIF when supported by the browser.
* Convert videos to WebM or MP4 when supported by the browser MediaRecorder API.
* Add text watermarks to converted images.
* Add logo/image watermarks to converted images.
* Choose watermark font size, position, color, boldness, overlay, and opacity.
* Show file size savings and the clock time when each file was converted.
* Download converted files directly from the browser.

Conversions happen in the visitor's browser. Files are not uploaded to your WordPress server by this plugin.

Video conversion support depends on the visitor's browser. Browser-based video conversion exports silent video for compatibility.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/`.
2. Activate the plugin from the WordPress Plugins screen.
3. Add `[khawaja_media_converter]` to a page or post.
4. Optionally open Media Converter in the WordPress admin menu to preview the tool.

== Frequently Asked Questions ==

= Does this plugin upload files to my server? =

No. Conversion is handled client-side in the browser.

= Why does MP4 conversion depend on the browser? =

The plugin uses browser-native media APIs, so available output formats depend on what the visitor's browser supports.

= Can I add a watermark to videos? =

Version 1.0.0 supports text and logo watermarks for images. Video watermarking is not included yet.

== Changelog ==

= 1.0.0 =
* Initial release.
