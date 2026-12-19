<?php
/**
 * Plugin Name: Bakkland lagerfiltre
 * Description: Søkefelt og nedtrekksfiltre (kategori, folietype, grunnfarge) på siden Bakkland → Lager.
 * Version: 1.0.0
 * Author: Bakkland Multiservice
 * Requires at least: 6.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'BKLF_VER', '1.0.0' );

add_action( 'admin_enqueue_scripts', function ( $hook ) {
	if ( 'bakkland_order_page_bk-lager' !== $hook ) {
		return;
	}
	wp_enqueue_style( 'bakkland-lagerfiltre', plugins_url( 'bklf.css', __FILE__ ), array(), BKLF_VER );
	wp_enqueue_script( 'bakkland-lagerfiltre', plugins_url( 'bklf.js', __FILE__ ), array(), BKLF_VER, true );
} );
