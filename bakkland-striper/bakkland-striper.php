<?php
/**
 * Plugin Name: Bakkland dekorstriper
 * Description: Dekorstriper i designverktøyets motivbibliotek (kategori «Dekorstriper»): rallystriper, flammer, fartsstriper, lyn og mer. Også valget «Vis designet bare på objektet» under Bakgrunnsbilde.
 * Version: 1.9.1
 * Author: Bakkland Multiservice
 * Requires PHP: 7.4
 */
if (!defined('ABSPATH')) exit;

define('BKSTR_VER', '1.9.1');

/** Synlig for alle kunder når innstillingen er på. Til da bare for administratorer. */
function bkstr_can_see() { return (bool) get_option('bkstr_public', false) || current_user_can('manage_options'); }

/* Designsiden skrives ut av «Bakkland bestilling» uten temaets wp_head/wp_footer,
   så skript og stil legges inn rett før </body> i den ferdige siden (samme måte som Bakkland 3D-print). */
function bkstr_tags() {
	$v = rawurlencode(BKSTR_VER);
	return '<link rel="stylesheet" id="bkstr-css" href="' . esc_url(plugins_url('bkstr.css', __FILE__) . '?ver=' . $v) . '">'
		. '<script id="bkstr-shapes" src="' . esc_url(plugins_url('bkstr-shapes.js', __FILE__) . '?ver=' . $v) . '"></script>'
		. '<script id="bkstr-js" src="' . esc_url(plugins_url('bkstr.js', __FILE__) . '?ver=' . $v) . '"></script>';
}
add_action('init', function () {
	if (is_admin() || wp_doing_ajax() || (defined('REST_REQUEST') && REST_REQUEST) || ($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') return;
	$uri = (string) ($_SERVER['REQUEST_URI'] ?? '');
	if (strpos($uri, '/wp-json/') !== false || strpos($uri, 'rest_route=') !== false || isset($_GET['bk3d_app'])) return;
	if (!bkstr_can_see()) return;
	ob_start(function ($html) {
		if (!is_string($html) || strpos($html, 'BakklandAccount') === false || strpos($html, 'bakkland-bestilling') === false) return $html;
		if (strpos($html, 'id="bkstr-js"') !== false) return $html;
		$pos = strripos($html, '</body>');
		return $pos === false ? $html . bkstr_tags() : substr_replace($html, bkstr_tags(), $pos, 0);
	});
}, 2);

/* Av/på for kundene: POST /wp-json/bakkland-striper/v1/settings {"public":true} (bare administrator) */
add_action('rest_api_init', function () {
	register_rest_route('bakkland-striper/v1', '/settings', ['methods' => 'POST', 'permission_callback' => function () { return current_user_can('manage_options'); }, 'callback' => function ($r) {
		if ($r->get_param('public') !== null) update_option('bkstr_public', (bool) $r->get_param('public'));
		return ['public' => (bool) get_option('bkstr_public', false)];
	}]);
});

/* Snarvei i utvidelseslisten */
add_filter('plugin_action_links_' . plugin_basename(__FILE__), function ($links) {
	$on = (bool) get_option('bkstr_public', false);
	$links[] = '<span>' . ($on ? 'Synlig for kunder' : 'Bare synlig for administratorer') . '</span>';
	return $links;
});
