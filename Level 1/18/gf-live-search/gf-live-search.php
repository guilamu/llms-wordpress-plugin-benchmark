<?php
/**
 * Plugin Name:       GF Live Search
 * Plugin URI:        https://github.com/yourusername/gf-live-search
 * Description:       Ajoute une recherche en temps réel ultra-rapide à la page de liste des formulaires Gravity Forms.
 * Version:           1.0.0
 * Author:            Antigravity
 * Author URI:        https://github.com/yourusername
 * Text Domain:       gf-live-search
 * Domain Path:       /languages
 * Requires at least: 5.6
 * Requires PHP:      7.4
 * Gravity Forms:     2.5
 *
 * @package GFLiveSearch
 */

// Si ce fichier est appelé directement, on avorte pour des raisons de sécurité.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Enregistre et charge les assets (JS et CSS) uniquement sur la page de liste des formulaires de Gravity Forms.
 *
 * @param string $hook_suffix Le suffixe de la page d'administration actuelle.
 */
function gfls_enqueue_assets( $hook_suffix ) {
	// Charger uniquement sur la page de liste des formulaires Gravity Forms
	// La page Gravity Forms correspond à ?page=gf_edit_forms
	$is_gf_forms_page = ( isset( $_GET['page'] ) && 'gf_edit_forms' === $_GET['page'] );

	if ( ! $is_gf_forms_page ) {
		return;
	}

	// Déterminer l'URL et le chemin de base du plugin
	$plugin_url = plugin_dir_url( __FILE__ );
	$plugin_dir = plugin_dir_path( __FILE__ );

	// Charger la feuille de style
	$css_file = 'assets/gf-live-search.css';
	$css_version = file_exists( $plugin_dir . $css_file ) ? filemtime( $plugin_dir . $css_file ) : '1.0.0';
	wp_enqueue_style(
		'gf-live-search-css',
		$plugin_url . $css_file,
		array(),
		$css_version
	);

	// Charger le script JavaScript
	$js_file = 'assets/gf-live-search.js';
	$js_version = file_exists( $plugin_dir . $js_file ) ? filemtime( $plugin_dir . $js_file ) : '1.0.0';
	wp_enqueue_script(
		'gf-live-search-js',
		$plugin_url . $js_file,
		array(),
		$js_version,
		true // Chargement asynchrone en fin de body
	);

	// Traduire les chaînes pour la logique JavaScript
	wp_localize_script(
		'gf-live-search-js',
		'gfLiveSearchL10n',
		array(
			'placeholder'  => __( 'Rechercher un formulaire...', 'gf-live-search' ),
			'no_results'   => __( 'Aucun formulaire trouvé.', 'gf-live-search' ),
			'found_one'    => __( '1 formulaire trouvé', 'gf-live-search' ),
			'found_multi'  => __( '%s formulaires trouvés', 'gf-live-search' ),
			'clear_search' => __( 'Effacer la recherche', 'gf-live-search' ),
		)
	);
}
add_action( 'admin_enqueue_scripts', 'gfls_enqueue_assets' );

/**
 * Charge le domaine de texte du plugin pour l'internationalisation (i18n).
 */
function gfls_load_textdomain() {
	load_plugin_textdomain(
		'gf-live-search',
		false,
		dirname( plugin_basename( __FILE__ ) ) . '/languages/'
	);
}
add_action( 'plugins_loaded', 'gfls_load_textdomain' );
