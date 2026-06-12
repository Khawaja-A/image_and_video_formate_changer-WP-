<?php
/**
 * Main plugin class.
 *
 * @package Khawaja_Image_Video_Format_Converter
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Loads the Media Library converter admin tool and secure upload endpoint.
 */
final class KIVFC_Plugin {
	/**
	 * Shortcode tag kept for compatibility with earlier builds.
	 */
	private const SHORTCODE = 'khawaja_media_converter';

	/**
	 * AJAX action name.
	 */
	private const AJAX_ACTION = 'kivfc_save_converted_media';

	/**
	 * AJAX nonce action.
	 */
	private const NONCE_ACTION = 'kivfc_save_media';

	/**
	 * Singleton instance.
	 *
	 * @var KIVFC_Plugin|null
	 */
	private static $instance = null;

	/**
	 * Admin page hook suffix.
	 *
	 * @var string
	 */
	private $admin_page_hook = '';

	/**
	 * Whether script data has been localized.
	 *
	 * @var bool
	 */
	private $script_data_loaded = false;

	/**
	 * Return the singleton instance.
	 *
	 * @return KIVFC_Plugin
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Activation callback.
	 *
	 * @return void
	 */
	public static function activate() {
		// The plugin stores no options or custom tables.
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		add_action( 'init', array( $this, 'load_textdomain' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_assets' ) );
		add_filter( 'the_posts', array( $this, 'maybe_enqueue_shortcode_assets' ) );
		add_shortcode( self::SHORTCODE, array( $this, 'render_shortcode' ) );
		add_action( 'admin_menu', array( $this, 'register_admin_page' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		add_action( 'wp_ajax_' . self::AJAX_ACTION, array( $this, 'save_converted_media' ) );
	}

	/**
	 * Load plugin translations.
	 *
	 * @return void
	 */
	public function load_textdomain() {
		load_plugin_textdomain(
			'khawaja-media-converter',
			false,
			dirname( plugin_basename( KIVFC_PLUGIN_FILE ) ) . '/languages'
		);
	}

	/**
	 * Register shared assets.
	 *
	 * @return void
	 */
	public function register_assets() {
		if ( ! wp_style_is( 'kivfc-converter', 'registered' ) ) {
			wp_register_style(
				'kivfc-converter',
				KIVFC_PLUGIN_URL . 'assets/css/converter.css',
				array(),
				KIVFC_VERSION
			);
		}

		if ( ! wp_script_is( 'kivfc-converter', 'registered' ) ) {
			wp_register_script(
				'kivfc-converter',
				KIVFC_PLUGIN_URL . 'assets/js/converter.js',
				array(),
				KIVFC_VERSION,
				true
			);
		}
	}

	/**
	 * Enqueue assets if a shortcode exists on the current frontend request.
	 *
	 * The tool is only shown to users who can access the Media Library.
	 *
	 * @param WP_Post[] $posts Queried posts.
	 * @return WP_Post[]
	 */
	public function maybe_enqueue_shortcode_assets( $posts ) {
		if ( is_admin() || empty( $posts ) || ! current_user_can( 'upload_files' ) ) {
			return $posts;
		}

		foreach ( $posts as $post ) {
			if ( isset( $post->post_content ) && has_shortcode( $post->post_content, self::SHORTCODE ) ) {
				$this->enqueue_assets();
				break;
			}
		}

		return $posts;
	}

	/**
	 * Render the shortcode.
	 *
	 * @param array<string,string> $atts Shortcode attributes.
	 * @return string
	 */
	public function render_shortcode( $atts ) {
		if ( ! current_user_can( 'upload_files' ) ) {
			return '<p>' . esc_html__( 'Media conversion is available to users who can upload files.', 'khawaja-media-converter' ) . '</p>';
		}

		$atts = shortcode_atts(
			array(
				'mode'         => 'image',
				'show_heading' => 'true',
			),
			(array) $atts,
			self::SHORTCODE
		);

		$default_mode = in_array( $atts['mode'], array( 'image', 'video' ), true ) ? $atts['mode'] : 'image';
		$show_heading = filter_var( $atts['show_heading'], FILTER_VALIDATE_BOOLEAN );

		$this->enqueue_assets();

		ob_start();
		?>
		<div class="kivfc-shortcode">
			<?php if ( $show_heading ) : ?>
				<header class="kivfc-shortcode__header">
					<img src="<?php echo esc_url( KIVFC_PLUGIN_URL . 'assets/images/plugin-logo.svg' ); ?>" alt="" width="72" height="72" />
					<div>
						<p><?php echo esc_html__( 'Image & Video Format Converter by Khawaja', 'khawaja-media-converter' ); ?></p>
						<h2><?php echo esc_html__( 'Convert existing WordPress media', 'khawaja-media-converter' ); ?></h2>
						<span><?php echo esc_html__( 'Created by Khawaja Abdul Rehman', 'khawaja-media-converter' ); ?></span>
					</div>
				</header>
			<?php endif; ?>
			<div
				class="kivfc-converter"
				data-kivfc-converter
				data-default-mode="<?php echo esc_attr( $default_mode ); ?>"
			></div>
		</div>
		<?php
		return (string) ob_get_clean();
	}

	/**
	 * Add the admin tool page.
	 *
	 * @return void
	 */
	public function register_admin_page() {
		$this->admin_page_hook = add_menu_page(
			esc_html__( 'Image & Video Format Converter by Khawaja', 'khawaja-media-converter' ),
			esc_html__( 'Format Converter', 'khawaja-media-converter' ),
			'upload_files',
			'kivfc-media-converter',
			array( $this, 'render_admin_page' ),
			$this->get_menu_icon(),
			58
		);
	}

	/**
	 * Enqueue assets on the admin tool page.
	 *
	 * @param string $hook_suffix Current admin hook suffix.
	 * @return void
	 */
	public function enqueue_admin_assets( $hook_suffix ) {
		if ( $hook_suffix !== $this->admin_page_hook ) {
			return;
		}

		$this->enqueue_assets();
	}

	/**
	 * Render the admin page.
	 *
	 * @return void
	 */
	public function render_admin_page() {
		if ( ! current_user_can( 'upload_files' ) ) {
			wp_die( esc_html__( 'You do not have permission to access this page.', 'khawaja-media-converter' ) );
		}

		?>
		<div class="wrap kivfc-admin-page">
			<div class="kivfc-admin-hero">
				<img class="kivfc-admin-logo" src="<?php echo esc_url( KIVFC_PLUGIN_URL . 'assets/images/plugin-logo.svg' ); ?>" alt="" width="92" height="92" />
				<div>
					<p><?php echo esc_html__( 'Image & Video Format Converter by Khawaja', 'khawaja-media-converter' ); ?></p>
					<h1><?php echo esc_html__( 'Convert existing WordPress images and videos', 'khawaja-media-converter' ); ?></h1>
					<span><?php echo esc_html__( 'Select files already uploaded in Media Library, convert them, and save the converted version back to WordPress.', 'khawaja-media-converter' ); ?></span>
					<span class="kivfc-creator-credit"><?php echo esc_html__( 'Created by Khawaja Abdul Rehman', 'khawaja-media-converter' ); ?></span>
				</div>
			</div>
			<div
				class="kivfc-converter"
				data-kivfc-converter
				data-default-mode="image"
			></div>
		</div>
		<?php
	}

	/**
	 * Save a converted browser-generated file back into the Media Library.
	 *
	 * @return void
	 */
	public function save_converted_media() {
		check_ajax_referer( self::NONCE_ACTION, 'nonce' );

		if ( ! current_user_can( 'upload_files' ) ) {
			wp_send_json_error(
				array( 'message' => esc_html__( 'You do not have permission to upload files.', 'khawaja-media-converter' ) ),
				403
			);
		}

		if ( empty( $_FILES['file'] ) || ! is_array( $_FILES['file'] ) ) {
			wp_send_json_error(
				array( 'message' => esc_html__( 'No converted file was received.', 'khawaja-media-converter' ) ),
				400
			);
		}

		$file = $_FILES['file']; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		$name = isset( $_POST['file_name'] ) ? sanitize_file_name( wp_unslash( $_POST['file_name'] ) ) : '';

		if ( '' !== $name ) {
			$file['name'] = $name;
		}

		$allowed_mimes = $this->get_allowed_mime_types();
		$filetype      = wp_check_filetype( $file['name'], $allowed_mimes );

		if ( empty( $filetype['type'] ) ) {
			wp_send_json_error(
				array( 'message' => esc_html__( 'This converted file type is not allowed.', 'khawaja-media-converter' ) ),
				400
			);
		}

		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';

		$upload = wp_handle_sideload(
			$file,
			array(
				'test_form' => false,
				'mimes'     => $allowed_mimes,
			)
		);

		if ( isset( $upload['error'] ) ) {
			wp_send_json_error(
				array( 'message' => sanitize_text_field( $upload['error'] ) ),
				400
			);
		}

		$source_attachment_id = isset( $_POST['source_attachment_id'] ) ? absint( wp_unslash( $_POST['source_attachment_id'] ) ) : 0;
		$attachment_title     = sanitize_text_field( pathinfo( $file['name'], PATHINFO_FILENAME ) );
		$attachment_id        = wp_insert_attachment(
			array(
				'post_mime_type' => $upload['type'],
				'post_title'     => $attachment_title,
				'post_content'   => '',
				'post_status'    => 'inherit',
			),
			$upload['file'],
			$source_attachment_id
		);

		if ( is_wp_error( $attachment_id ) ) {
			wp_delete_file( $upload['file'] );
			wp_send_json_error(
				array( 'message' => $attachment_id->get_error_message() ),
				500
			);
		}

		$metadata = wp_generate_attachment_metadata( $attachment_id, $upload['file'] );
		if ( ! is_wp_error( $metadata ) && ! empty( $metadata ) ) {
			wp_update_attachment_metadata( $attachment_id, $metadata );
		}

		if ( $source_attachment_id > 0 ) {
			update_post_meta( $attachment_id, '_kivfc_source_attachment_id', $source_attachment_id );
		}

		wp_send_json_success(
			array(
				'id'       => $attachment_id,
				'url'      => wp_get_attachment_url( $attachment_id ),
				'editUrl'  => get_edit_post_link( $attachment_id, 'raw' ),
				'title'    => get_the_title( $attachment_id ),
				'mimeType' => get_post_mime_type( $attachment_id ),
			)
		);
	}

	/**
	 * Enqueue and localize assets.
	 *
	 * @return void
	 */
	private function enqueue_assets() {
		$this->register_assets();

		wp_enqueue_media();
		wp_enqueue_style( 'kivfc-converter' );
		wp_enqueue_script( 'kivfc-converter' );

		if ( $this->script_data_loaded ) {
			return;
		}

		wp_localize_script(
			'kivfc-converter',
			'kivfcConverterData',
			array(
				'ajaxUrl'      => admin_url( 'admin-ajax.php' ),
				'ajaxAction'   => self::AJAX_ACTION,
				'nonce'        => wp_create_nonce( self::NONCE_ACTION ),
				'maxSelection' => 50,
				'logoUrl'      => KIVFC_PLUGIN_URL . 'assets/images/plugin-logo.svg',
				'creatorName'  => 'Khawaja Abdul Rehman',
				'creatorUrl'   => 'https://github.com/Khawaja-A',
				'strings'      => $this->get_script_strings(),
			)
		);

		$this->script_data_loaded = true;
	}

	/**
	 * Return script labels.
	 *
	 * @return array<string,string>
	 */
	private function get_script_strings() {
		return array(
			'imageMode'           => esc_html__( 'Images', 'khawaja-media-converter' ),
			'videoMode'           => esc_html__( 'Videos', 'khawaja-media-converter' ),
			'selectImages'        => esc_html__( 'Select Images from Media Library', 'khawaja-media-converter' ),
			'selectVideos'        => esc_html__( 'Select Videos from Media Library', 'khawaja-media-converter' ),
			'selectLogo'          => esc_html__( 'Select Logo from Media Library', 'khawaja-media-converter' ),
			'changeSelection'     => esc_html__( 'Change Selection', 'khawaja-media-converter' ),
			'convertImages'       => esc_html__( 'Convert Images and Save', 'khawaja-media-converter' ),
			'convertVideos'       => esc_html__( 'Convert Videos and Save', 'khawaja-media-converter' ),
			'clear'               => esc_html__( 'Clear', 'khawaja-media-converter' ),
			'convertedAt'         => esc_html__( 'Converted at', 'khawaja-media-converter' ),
			'lastConverted'       => esc_html__( 'Last converted:', 'khawaja-media-converter' ),
			'noSelection'         => esc_html__( 'Select media from the WordPress Media Library first.', 'khawaja-media-converter' ),
			'noFilesConverted'    => esc_html__( 'No files were converted. Check the file list for errors.', 'khawaja-media-converter' ),
			'unsupportedVideo'    => esc_html__( 'This browser does not support the selected video output format.', 'khawaja-media-converter' ),
			'videoAudioNotice'    => esc_html__( 'Video conversion uses browser media APIs. Some browsers may export silent video or may not support MP4.', 'khawaja-media-converter' ),
			'openAttachment'      => esc_html__( 'Open attachment', 'khawaja-media-converter' ),
			'download'            => esc_html__( 'Download', 'khawaja-media-converter' ),
			'savedToLibrary'      => esc_html__( 'Saved to Media Library', 'khawaja-media-converter' ),
			'savingToLibrary'     => esc_html__( 'Saving to Media Library', 'khawaja-media-converter' ),
			'conversionSettings'  => esc_html__( 'Conversion settings', 'khawaja-media-converter' ),
			'selectedMedia'       => esc_html__( 'Selected Media', 'khawaja-media-converter' ),
			'conversionResults'   => esc_html__( 'Conversion results', 'khawaja-media-converter' ),
			'mediaLibraryOnly'    => esc_html__( 'This tool only uses files that already exist in your WordPress Media Library.', 'khawaja-media-converter' ),
			'fetchError'          => esc_html__( 'The selected media file could not be read from your site.', 'khawaja-media-converter' ),
			'uploadError'         => esc_html__( 'The converted file could not be saved to the Media Library.', 'khawaja-media-converter' ),
		);
	}

	/**
	 * Allowed converted output MIME types.
	 *
	 * @return array<string,string>
	 */
	private function get_allowed_mime_types() {
		return array(
			'webp' => 'image/webp',
			'jpg'  => 'image/jpeg',
			'jpeg' => 'image/jpeg',
			'png'  => 'image/png',
			'avif' => 'image/avif',
			'webm' => 'video/webm',
			'mp4'  => 'video/mp4',
		);
	}

	/**
	 * Return a compact SVG data URI for the admin menu icon.
	 *
	 * @return string
	 */
	private function get_menu_icon() {
		$icon_path = KIVFC_PLUGIN_DIR . 'assets/images/plugin-logo-menu.svg';

		if ( ! file_exists( $icon_path ) ) {
			return 'dashicons-format-gallery';
		}

		$svg = file_get_contents( $icon_path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		if ( false === $svg ) {
			return 'dashicons-format-gallery';
		}

		return 'data:image/svg+xml;base64,' . base64_encode( $svg ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode
	}
}
