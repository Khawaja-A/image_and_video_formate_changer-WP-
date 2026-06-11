# Khawaja Image & Video Format Converter for WordPress

A WordPress plugin that adds a browser-based media converter with image watermark tools.

## Usage

Install and activate the plugin, then add this shortcode to any page or post:

```text
[khawaja_media_converter]
```

You can also preview it from **Media Converter** in the WordPress admin menu.

## Features

- Image conversion: WebP, JPEG, PNG, AVIF where supported by the browser
- Video conversion: WebM, MP4 where supported by the browser MediaRecorder API
- Text watermark controls: text, font size, position, color, boldness, overlay, opacity
- Logo/image watermark controls: logo upload, size, position, overlay, opacity
- Result cards show file sizes, savings, and converted-at clock time
- Client-side conversion; files are not uploaded to WordPress by this plugin

## WordPress Notes

- Main plugin file includes a standard WordPress plugin header.
- Public UI is rendered through the `[khawaja_media_converter]` shortcode.
- Assets are local to the plugin and enqueued through WordPress APIs.
- PHP output is escaped and plugin identifiers are prefixed with `kivfc`.
- The plugin stores no options, custom tables, or uploaded media.
