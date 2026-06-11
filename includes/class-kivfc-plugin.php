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
 * Loads assets, shortcode output, and the admin preview page.
 */
final class KIVFC_Plugin {
	/**
	 * Shortcode tag.
	 */
	private const SHORTCODE = 'khawaja_media_converter';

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
	 * Register frontend assets.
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
	 * Enqueue assets if the current posts contain the plugin shortcode.
	 *
	 * @param WP_Post[] $posts Queried posts.
	 * @return WP_Post[]
	 */
	public function maybe_enqueue_shortcode_assets( $posts ) {
		if ( is_admin() || empty( $posts ) ) {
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
	 * Render the public shortcode.
	 *
	 * @param array<string,string> $atts Shortcode attributes.
	 * @return string
	 */
	public function render_shortcode( $atts ) {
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
					<p><?php echo esc_html__( 'Media Format Converter', 'khawaja-media-converter' ); ?></p>
					<h2><?php echo esc_html__( 'Convert images and videos', 'khawaja-media-converter' ); ?></h2>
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
	 * Add the admin preview page.
	 *
	 * @return void
	 */
	public function register_admin_page() {
		$this->admin_page_hook = add_menu_page(
			esc_html__( 'Media Converter', 'khawaja-media-converter' ),
			esc_html__( 'Media Converter', 'khawaja-media-converter' ),
			'upload_files',
			'kivfc-media-converter',
			array( $this, 'render_admin_page' ),
			'dashicons-format-gallery',
			58
		);
	}

	/**
	 * Enqueue plugin assets on the admin preview page.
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
			<h1><?php echo esc_html__( 'Khawaja Media Converter', 'khawaja-media-converter' ); ?></h1>
			<p>
				<?php echo esc_html__( 'Use this shortcode on any page or post:', 'khawaja-media-converter' ); ?>
				<code>[khawaja_media_converter]</code>
			</p>
			<?php echo do_shortcode( '[khawaja_media_converter show_heading="false"]' ); ?>
		</div>
		<?php
	}

	/**
	 * Enqueue and localize assets.
	 *
	 * @return void
	 */
	private function enqueue_assets() {
		$this->register_assets();

		wp_enqueue_style( 'kivfc-converter' );
		wp_enqueue_script( 'kivfc-converter' );

		if ( $this->script_data_loaded ) {
			return;
		}

		wp_localize_script(
			'kivfc-converter',
			'kivfcConverterData',
			array(
				'maxImageFiles' => 100,
				'maxVideoFiles' => 20,
				'strings'       => array(
					'imageMode'          => esc_html__( 'Images', 'khawaja-media-converter' ),
					'videoMode'          => esc_html__( 'Videos', 'khawaja-media-converter' ),
					'queue'              => esc_html__( 'Queue', 'khawaja-media-converter' ),
					'results'            => esc_html__( 'Results', 'khawaja-media-converter' ),
					'output'             => esc_html__( 'Output', 'khawaja-media-converter' ),
					'chooseFiles'        => esc_html__( 'Choose Files', 'khawaja-media-converter' ),
					'download'           => esc_html__( 'Download', 'khawaja-media-converter' ),
					'clear'              => esc_html__( 'Clear', 'khawaja-media-converter' ),
					'convertImages'      => esc_html__( 'Convert Images', 'khawaja-media-converter' ),
					'convertVideos'      => esc_html__( 'Convert Videos', 'khawaja-media-converter' ),
					'convertedAt'        => esc_html__( 'Converted at', 'khawaja-media-converter' ),
					'lastConverted'      => esc_html__( 'Last converted:', 'khawaja-media-converter' ),
					'noFilesConverted'   => esc_html__( 'No files were converted. Check the file list for errors.', 'khawaja-media-converter' ),
					'unsupportedVideo'   => esc_html__( 'This browser does not support the selected video output format.', 'khawaja-media-converter' ),
					'videoAudioNotice'   => esc_html__( 'Video conversion is browser-based and exports silent video for compatibility.', 'khawaja-media-converter' ),
					'watermarkLogoError' => esc_html__( 'Choose an image file for the watermark logo.', 'khawaja-media-converter' ),
				),
			)
		);

		$this->script_data_loaded = true;
	}
}
