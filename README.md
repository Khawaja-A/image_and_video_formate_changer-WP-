# Image & Video Format Converter by Khawaja

A WordPress plugin that converts existing Media Library images and videos, then saves the converted output back to WordPress.

Created by **Khawaja Abdul Rehman**.

## Usage

Install and activate the plugin, then open:

**Format Converter**

The shortcode `[khawaja_media_converter]` is still available for logged-in users who can upload files.

## Features

- Select images and videos already uploaded to the WordPress Media Library
- Beautiful refreshed plugin logo and app icon
- Image conversion: WebP, JPEG, PNG, AVIF where supported by the browser
- Video conversion: WebM, MP4 where supported by the browser MediaRecorder API
- Converted files are saved as new WordPress Media Library attachments
- Custom plugin logo and WordPress admin branding
- Text watermark controls: text, font size, position, color, boldness, overlay, opacity
- Logo/image watermark controls using an existing Media Library image
- Result cards show file sizes, savings, and converted-at clock time
- Light-mode WordPress admin interface

## WordPress Notes

- Main plugin file includes a standard WordPress plugin header.
- Main UI is rendered in the top-level `Format Converter` admin menu.
- Plugin metadata includes Khawaja Abdul Rehman as the author.
- Public shortcode output is restricted to users with the `upload_files` capability.
- Assets are local to the plugin and enqueued through WordPress APIs.
- PHP output is escaped and plugin identifiers are prefixed with `kivfc`.
- The plugin stores no options or custom tables.
- Converted media is saved through a nonce-protected WordPress AJAX endpoint.
