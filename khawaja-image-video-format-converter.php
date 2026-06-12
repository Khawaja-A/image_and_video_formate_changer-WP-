<?php
/**
 * Plugin Name:       Image & Video Format Converter by Khawaja
 * Plugin URI:        https://github.com/Khawaja-A/image_and_video_formate_changer-WP-
 * Description:       Convert existing WordPress Media Library images and videos with image watermark options.
 * Version:           1.3.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Khawaja Abdul Rehman
 * Author URI:        https://github.com/Khawaja-A
 * License:           GPL v2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       khawaja-media-converter
 * Domain Path:       /languages
 *
 * @package Khawaja_Image_Video_Format_Converter
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'KIVFC_VERSION', '1.3.0' );
define( 'KIVFC_PLUGIN_FILE', __FILE__ );
define( 'KIVFC_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'KIVFC_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once KIVFC_PLUGIN_DIR . 'includes/class-kivfc-plugin.php';

register_activation_hook( KIVFC_PLUGIN_FILE, array( 'KIVFC_Plugin', 'activate' ) );

add_action( 'plugins_loaded', array( 'KIVFC_Plugin', 'instance' ) );
