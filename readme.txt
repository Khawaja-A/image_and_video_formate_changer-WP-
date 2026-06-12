=== Image & Video Format Converter by Khawaja ===
Contributors: khawaja-a
Tags: image converter, video converter, webp, watermark, media
Requires at least: 6.0
Tested up to: 7.0
Requires PHP: 7.4
Stable tag: 1.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Convert existing WordPress Media Library images and videos with optional text or logo watermarks for images.

Created by Khawaja Abdul Rehman.

== Description ==

Image & Video Format Converter by Khawaja adds a Media Library conversion tool to WordPress.

Open the tool from:

`Format Converter`

The plugin can also render for logged-in users with upload permissions using:

`[khawaja_media_converter]`

Features:

* Select images and videos that already exist in the WordPress Media Library.
* Convert images to WebP, JPEG, PNG, and AVIF when supported by the browser.
* Convert videos to WebM or MP4 when supported by the browser MediaRecorder API.
* Save converted files back into the WordPress Media Library as new attachments.
* Branded light-mode admin interface with custom plugin logo.
* Add text watermarks to converted images.
* Add logo/image watermarks to converted images.
* Choose watermark font size, position, color, boldness, overlay, and opacity.
* Show file size savings and the clock time when each file was converted.
* Download converted files directly from the browser.

Conversions happen in the browser, then the converted result is uploaded back into the WordPress Media Library.

Video conversion support depends on the visitor's browser. Browser-based video conversion exports silent video for compatibility.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/`.
2. Activate the plugin from the WordPress Plugins screen.
3. Open Format Converter in the WordPress admin menu.
4. Select existing Media Library images or videos and convert them.

== Frequently Asked Questions ==

= Does this plugin use files from my computer? =

No. The converter only selects files already uploaded to the WordPress Media Library. The converted output is saved back as a new attachment.

= Why does MP4 conversion depend on the browser? =

The plugin uses browser-native media APIs, so available output formats depend on what the visitor's browser supports.

= Can I add a watermark to videos? =

Version 1.0.0 supports text and logo watermarks for images. Video watermarking is not included yet.

== Changelog ==

= 1.3.0 =
* Rename plugin to Image & Video Format Converter by Khawaja.
* Refresh the plugin logo and app icon artwork.

= 1.2.0 =
* Add custom plugin logo and admin menu icon.
* Add creator details for Khawaja Abdul Rehman in the plugin UI and metadata.

= 1.1.0 =
* Redesign the plugin as a light-mode Media Library converter.
* Select existing WordPress images and videos instead of local files.
* Save converted output back into the Media Library.

= 1.0.0 =
* Initial release.
