<?php
/**
 * Plugin Name: Bakkland 3D-print
 * Description: 3D-print som eget valg i designverktøyet, i samme handlekurv som vinyl. Tar imot 3D-bestillinger med 3MF- og STL-filer, med knapp for å åpne dem i Bambu Studio.
 * Version: 1.4.1
 * Author: Bakkland Multiservice
 * Requires PHP: 7.4
 */
if (!defined('ABSPATH')) exit;

define('BK3D_VER', '1.4.0');

/** Lenke som åpner filen rett i Bambu Studio (Windows/Linux: bambustudio://open?file=…). */
function bk3d_bambu_link($url) { return 'bambustudio://open?file=' . rawurlencode($url); }
function bk3d_file_buttons($i, $post_id = 0, $n = -1) {
	$h = '';
	if (!empty($i['file3mf']) && $post_id && $n >= 0) $h .= bk3d_print_button($post_id, $n) . ' ';
	if (!empty($i['file3mf'])) $h .= '<a class="button button-primary" href="' . esc_url(bk3d_bambu_link($i['file3mf']), ['bambustudio']) . '">Åpne i Bambu Studio</a> <a class="button" href="' . esc_url($i['file3mf']) . '" download>3MF</a> ';
	if (!empty($i['file'])) $h .= '<a class="button" href="' . esc_url($i['file']) . '" download>STL</a>';
	return $h;
}

/** Synlig for kundene først når innstillingen er slått på. Til da bare for administratorer. */
function bk3d_public() { return (bool) get_option('bk3d_public', false); }
function bk3d_can_see() { return bk3d_public() || current_user_can('manage_options'); }
function bk3d_email() { return get_option('bk3d_email', 'post@bakklandmultiservice.no'); }

/* ---------- 3D-bestillinger i admin, under Bakkland ---------- */
add_action('init', function () {
	register_post_type('bk3d_order', [
		'labels' => [
			'name' => '3D-bestillinger', 'singular_name' => '3D-bestilling', 'menu_name' => '3D-bestillinger',
			'all_items' => '3D-bestillinger', 'edit_item' => '3D-bestilling', 'search_items' => 'Søk i 3D-bestillinger',
			'not_found' => 'Ingen 3D-bestillinger ennå.',
		],
		'public' => false, 'show_ui' => true, 'show_in_rest' => false,
		'show_in_menu' => 'edit.php?post_type=bakkland_order',
		'supports' => ['title'],
		'capability_type' => 'post', 'map_meta_cap' => true,
		'capabilities' => ['create_posts' => 'do_not_allow'],
	]);
});

add_filter('manage_bk3d_order_posts_columns', function ($c) {
	return ['cb' => $c['cb'], 'title' => 'Bestilling', 'bk3d_customer' => 'Kunde', 'bk3d_items' => 'Deler', 'bk3d_files' => '3D-filer', 'bk3d_total' => 'Veiledende pris', 'bk3d_vinyl' => 'Vinyl i samme bestilling', 'date' => 'Mottatt'];
});
add_action('manage_bk3d_order_posts_custom_column', function ($col, $id) {
	$c = (array) get_post_meta($id, '_bk3d_customer', true);
	$items = (array) get_post_meta($id, '_bk3d_items', true);
	if ($col === 'bk3d_customer') echo esc_html(trim(($c['name'] ?? '') . ' ' . ($c['companyName'] ? '(' . $c['companyName'] . ')' : ''))) . '<br>' . esc_html(trim(($c['phone'] ?? '') . ' ' . ($c['email'] ?? '')));
	if ($col === 'bk3d_files') foreach (array_values($items) as $n => $i) echo '<div style="margin:2px 0">' . bk3d_file_buttons($i, $id, $n) . '</div>';
	if ($col === 'bk3d_items') echo esc_html(array_sum(array_map(function ($i) { return (int) ($i['quantity'] ?? 1); }, $items)) . ' stk');
	if ($col === 'bk3d_total') { $t = get_post_meta($id, '_bk3d_total', true); echo $t !== '' ? esc_html('ca. ' . number_format_i18n((float) $t, 0) . ' kr') : '–'; }
	if ($col === 'bk3d_vinyl') { $v = (int) get_post_meta($id, '_bk3d_vinyl', true); echo $v ? '<a href="' . esc_url(admin_url('post.php?post=' . $v . '&action=edit')) . '">#' . $v . '</a>' : '–'; }
}, 10, 2);

add_action('add_meta_boxes_bk3d_order', function () {
	add_meta_box('bk3d_details', 'Bestillingen', 'bk3d_details_box', 'bk3d_order', 'normal', 'high');
});
function bk3d_details_box($post) {
	$c = (array) get_post_meta($post->ID, '_bk3d_customer', true);
	$items = (array) get_post_meta($post->ID, '_bk3d_items', true);
	$notes = (string) get_post_meta($post->ID, '_bk3d_notes', true);
	$vinyl = (int) get_post_meta($post->ID, '_bk3d_vinyl', true);
	$total = get_post_meta($post->ID, '_bk3d_total', true);
	echo '<h3>Kunde</h3><p>' . esc_html($c['name'] ?? '') . ($c['type'] === 'company' ? '<br>' . esc_html($c['companyName'] . ' ' . $c['organizationNumber']) : '') . '<br>' . esc_html($c['phone'] ?? '') . '<br>' . ($c['email'] ? '<a href="mailto:' . esc_attr($c['email']) . '">' . esc_html($c['email']) . '</a>' : '') . '</p>';
	if ($vinyl) echo '<p>Vinyl i samme bestilling: <a href="' . esc_url(admin_url('post.php?post=' . $vinyl . '&action=edit')) . '">#' . $vinyl . '</a></p>';
	if ($notes !== '') echo '<h3>Kommentar</h3><p>' . nl2br(esc_html($notes)) . '</p>';
	echo '<h3>3D-deler</h3><table class="widefat striped"><thead><tr><th>Del</th><th>Antall</th><th>Veil. pris per stk</th><th>3D-fil</th></tr></thead><tbody>';
	foreach (array_values($items) as $n => $i) {
		echo '<tr><td><strong>' . esc_html($i['name']) . '</strong><br><small>' . nl2br(esc_html($i['summary'])) . '</small>';
		if (!empty($i['design'])) echo '<br><small><a href="' . esc_url(home_url('/?bk3d_app=1#design=' . rawurlencode($i['design']))) . '" target="_blank">Åpne designet i 3D-verktøyet</a></small>';
		if (!empty($i['photo'])) echo '<br><a href="' . esc_url($i['photo']) . '" target="_blank"><img src="' . esc_url($i['photo']) . '" alt="Kundens bilde" style="max-width:240px;max-height:180px;margin-top:6px;border-radius:6px"></a>';
		echo '</td><td>' . (int) $i['quantity'] . '</td><td>' . ($i['price'] !== null ? esc_html('ca. ' . number_format_i18n((float) $i['price'], 0) . ' kr') : '–') . '</td><td>' . bk3d_file_buttons($i, $post->ID, $n) . '</td></tr>';
	}
	echo '</tbody></table>';
	if ($total !== '') echo '<p><strong>Veiledende sum 3D: ca. ' . esc_html(number_format_i18n((float) $total, 0)) . ' kr</strong> (bekreftes før print)</p>';
}

/* ---------- Print-agent på PC-en: kø med jobber ----------
   «Send til printer» legger en jobb i køen. Programmet på verkstedets PC henter jobbene
   (med en hemmelig nøkkel), slicer filen med Bambu Studio og legger den på printerens SD-kort. */
function bk3d_agent_token() {
	$t = (string) get_option('bk3d_agent_token', '');
	if (strlen($t) < 32) { $t = wp_generate_password(40, false, false); update_option('bk3d_agent_token', $t, false); }
	return $t;
}
function bk3d_jobs() { $j = get_option('bk3d_jobs', []); return is_array($j) ? $j : []; }
function bk3d_save_jobs($j) {
	uasort($j, function ($a, $b) { return $b['time'] <=> $a['time']; });
	update_option('bk3d_jobs', array_slice($j, 0, 60, true), false);
}
function bk3d_job_for($post_id, $n) {
	foreach (bk3d_jobs() as $id => $j) if ((int) $j['post'] === (int) $post_id && (int) $j['item'] === (int) $n) return $j + ['id' => $id];
	return null;
}
function bk3d_status_text($j) {
	$s = ['ventende' => 'Venter på PC-en', 'henter' => 'PC-en henter filen', 'slicer' => 'Slicer', 'sender' => 'Sender til printeren', 'ferdig' => 'Ligger på printerens SD-kort', 'feil' => 'Feil'];
	$t = $s[$j['status']] ?? $j['status'];
	if (!empty($j['msg'])) $t .= ': ' . $j['msg'];
	return $t . ' (' . wp_date('j.n. H:i', (int) ($j['updated'] ?? $j['time'])) . ')';
}
function bk3d_print_button($post_id, $n) {
	$url = wp_nonce_url(admin_url('admin-post.php?action=bk3d_print&post=' . (int) $post_id . '&item=' . (int) $n), 'bk3d_print_' . $post_id . '_' . $n);
	$j = bk3d_job_for($post_id, $n);
	$h = '<a class="button button-primary" href="' . esc_url($url) . '">' . ($j ? 'Send på nytt' : 'Send til printer') . '</a>';
	if ($j) $h .= '<br><small style="color:' . ($j['status'] === 'feil' ? '#b32d2e' : ($j['status'] === 'ferdig' ? '#007017' : '#50575e')) . '">' . esc_html(bk3d_status_text($j)) . '</small><br>';
	return $h;
}
add_action('admin_post_bk3d_print', function () {
	$post_id = (int) ($_GET['post'] ?? 0); $n = (int) ($_GET['item'] ?? -1);
	if (!current_user_can('edit_post', $post_id)) wp_die('Ingen tilgang.');
	check_admin_referer('bk3d_print_' . $post_id . '_' . $n);
	$items = array_values((array) get_post_meta($post_id, '_bk3d_items', true));
	if (empty($items[$n]['file3mf'])) wp_die('Denne delen har ingen 3MF-fil.');
	$jobs = bk3d_jobs();
	foreach ($jobs as $id => $j) if ((int) $j['post'] === $post_id && (int) $j['item'] === $n) unset($jobs[$id]);
	$jobs['j' . $post_id . '-' . $n . '-' . time()] = [
		'post' => $post_id, 'item' => $n, 'name' => (string) ($items[$n]['name'] ?? '3D-del'), 'file' => $items[$n]['file3mf'],
		'quantity' => (int) ($items[$n]['quantity'] ?? 1), 'status' => 'ventende', 'msg' => '', 'time' => time(), 'updated' => time(),
	];
	bk3d_save_jobs($jobs);
	wp_safe_redirect(wp_get_referer() ?: admin_url('edit.php?post_type=bk3d_order'));
	exit;
});
// Siden «Print-agent» under 3D-bestillinger: nøkkelen og nedlasting av programmet
add_action('admin_menu', function () {
	add_submenu_page('edit.php?post_type=bakkland_order', 'Print-agent', 'Print-agent (PC)', 'manage_options', 'bk3d-agent', 'bk3d_agent_page');
});
function bk3d_agent_page() {
	if (isset($_POST['bk3d_new_token']) && check_admin_referer('bk3d_new_token')) delete_option('bk3d_agent_token');
	$tok = bk3d_agent_token(); $seen = (int) get_option('bk3d_agent_seen', 0);
	echo '<div class="wrap"><h1>Print-agent på PC-en</h1>';
	echo '<p>Programmet på verkstedets PC henter jobbene du sender med «Send til printer», slicer dem med Bambu Studio og legger dem på SD-kortet i printeren.</p>';
	echo '<p><strong>Sist sett:</strong> ' . ($seen ? esc_html(wp_date('j.n.Y H:i:s', $seen)) : 'aldri') . '</p>';
	echo '<p><a class="button button-primary" href="' . esc_url(wp_nonce_url(admin_url('admin-post.php?action=bk3d_agent_dl'), 'bk3d_agent_dl')) . '">Last ned programmet (bakkland-print-agent.ps1)</a> <small>Nettadressen og nøkkelen er lagt inn i filen.</small></p>';
	echo '<ol><li>Last ned programmet og legg det for eksempel på skrivebordet på PC-en der Bambu Studio er installert.</li><li>Høyreklikk filen og velg «Kjør med PowerShell». Første gang spør det om printerens IP-adresse og tilgangskode (printerskjermen: Innstillinger → WLAN).</li><li>La vinduet stå åpent. Trykk «Send til printer» på en 3D-bestilling, så slicer PC-en filen og legger den på SD-kortet i printeren. Start printen fra printerskjermen eller i Handy.</li></ol>';
	echo '<form method="post">'; wp_nonce_field('bk3d_new_token');
	echo '<p>Nøkkel: <code>' . esc_html(substr($tok, 0, 6)) . '…</code> <button class="button" name="bk3d_new_token" value="1" onclick="return confirm(\'Lage ny nøkkel? Programmet på PC-en må lastes ned på nytt.\')">Lag ny nøkkel</button></p></form>';
	echo '<h2>Siste jobber</h2><table class="widefat striped"><thead><tr><th>Bestilling</th><th>Del</th><th>Status</th></tr></thead><tbody>';
	foreach (bk3d_jobs() as $j) echo '<tr><td>' . ($j['post'] ? '<a href="' . esc_url(admin_url('post.php?post=' . (int) $j['post'] . '&action=edit')) . '">#' . (int) $j['post'] . '</a>' : 'Fra designeren') . '</td><td>' . esc_html($j['name']) . '</td><td>' . esc_html(bk3d_status_text($j)) . '</td></tr>';
	echo '</tbody></table></div>';
}
add_action('admin_post_bk3d_agent_dl', function () {
	if (!current_user_can('manage_options')) wp_die('Ingen tilgang.');
	check_admin_referer('bk3d_agent_dl');
	$ps = (string) @file_get_contents(__DIR__ . '/bakkland-print-agent.ps1');
	$ps = str_replace(['__BK3D_URL__', '__BK3D_TOKEN__'], [rest_url('bakkland3d/v1/agent'), bk3d_agent_token()], $ps);
	nocache_headers();
	header('Content-Type: text/plain; charset=utf-8');
	header('Content-Disposition: attachment; filename="bakkland-print-agent.ps1"');
	echo "\xEF\xBB\xBF" . $ps; // BOM, så Windows PowerShell leser æøå riktig
	exit;
});
function bk3d_agent_ok(WP_REST_Request $r) {
	$t = (string) $r->get_header('x-bk3d-token');
	if ($t === '' || !hash_equals(bk3d_agent_token(), $t)) return false;
	update_option('bk3d_agent_seen', time(), false);
	return true;
}

/* ---------- Selve 3D-verktøyet (HTML lagres i en innstilling) ---------- */
add_action('template_redirect', function () {
	if (!isset($_GET['bk3d_app'])) return;
	nocache_headers();
	if (!bk3d_can_see()) { status_header(404); exit; }
	header('Content-Type: text/html; charset=utf-8');
	header('X-Robots-Tag: noindex, nofollow');
	echo (string) get_option('bk3d_app', '<!DOCTYPE html><p>3D-verktøyet er ikke lastet opp ennå.</p>');
	exit;
});

/* ---------- Skript og stil i designverktøyet ----------
   Designsiden skrives ut av «Bakkland bestilling» uten temaets wp_head/wp_footer,
   så skript og stil legges inn rett før </body> i den ferdige siden. */
function bk3d_tags() {
	$ver = BK3D_VER . '-' . substr((string) get_option('bk3d_app_ver', ''), 0, 8);
	$cfg = [
		'app' => add_query_arg('bk3d_app', rawurlencode(substr((string) get_option('bk3d_app_ver', '1'), 0, 12)), home_url('/')),
		'orders' => rest_url('bakkland3d/v1/orders'),
		'nonce' => wp_create_nonce('wp_rest'),
		'loggedIn' => is_user_logged_in(),
	];
	return '<link rel="stylesheet" id="bk3d-css" href="' . esc_url(add_query_arg('ver', $ver, plugins_url('bk3d.css', __FILE__))) . '">'
		. '<script id="bk3d-cfg">window.BK3D_CFG=' . wp_json_encode($cfg) . ';</script>'
		. '<script id="bk3d-js" src="' . esc_url(add_query_arg('ver', $ver, plugins_url('bk3d.js', __FILE__))) . '"></script>';
}
add_action('init', function () {
	if (is_admin() || wp_doing_ajax() || (defined('REST_REQUEST') && REST_REQUEST) || ($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') return;
	$uri = (string) ($_SERVER['REQUEST_URI'] ?? '');
	if (strpos($uri, '/wp-json/') !== false || strpos($uri, 'rest_route=') !== false || isset($_GET['bk3d_app'])) return;
	if (!bk3d_can_see()) return;
	ob_start(function ($html) {
		if (!is_string($html) || strpos($html, 'BakklandAccount') === false || strpos($html, 'bk-chooser') === false && strpos($html, 'bakkland-bestilling') === false) return $html;
		if (strpos($html, 'id="bk3d-js"') !== false) return $html;
		$pos = strripos($html, '</body>');
		return $pos === false ? $html . bk3d_tags() : substr_replace($html, bk3d_tags(), $pos, 0);
	});
}, 1);

/* ---------- REST ---------- */
add_action('rest_api_init', function () {
	$admin = function () { return current_user_can('manage_options'); };
	register_rest_route('bakkland3d/v1', '/app', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function ($r) {
		$html = (string) $r->get_param('html');
		if (strlen($html) < 1000 || stripos($html, '<html') === false) return new WP_Error('bk3d_bad', 'Ugyldig HTML.', ['status' => 400]);
		update_option('bk3d_app', $html, false);
		update_option('bk3d_app_ver', md5($html), false);
		return ['ok' => true, 'bytes' => strlen($html)];
	}]);
	register_rest_route('bakkland3d/v1', '/settings', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function ($r) {
		if ($r->has_param('public')) update_option('bk3d_public', (bool) $r->get_param('public'));
		if ($r->has_param('email') && is_email($r->get_param('email'))) update_option('bk3d_email', sanitize_email($r->get_param('email')));
		return ['public' => bk3d_public(), 'email' => bk3d_email()];
	}]);
	register_rest_route('bakkland3d/v1', '/agent/jobs', ['methods' => 'GET', 'permission_callback' => 'bk3d_agent_ok', 'callback' => function () {
		$out = [];
		foreach (bk3d_jobs() as $id => $j) if ($j['status'] === 'ventende') $out[] = ['id' => $id, 'name' => $j['name'], 'file' => $j['file'], 'quantity' => $j['quantity'], 'order' => $j['post'] ? (int) $j['post'] : 'direkte'];
		return ['jobs' => array_reverse($out)];
	}]);
	// Direkte fra 3D-designeren (bare administrator): lagre 3MF og legg den i køen uten bestilling
	register_rest_route('bakkland3d/v1', '/agent/can', ['methods' => 'GET', 'permission_callback' => $admin, 'callback' => function () { return ['ok' => true]; }]);
	register_rest_route('bakkland3d/v1', '/agent/send', ['methods' => 'POST', 'permission_callback' => $admin, 'callback' => function ($r) {
		$mf = base64_decode((string) $r->get_param('mf3'), true);
		if ($mf === false || strlen($mf) < 100 || substr($mf, 0, 2) !== 'PK' || strlen($mf) > 40 * 1024 * 1024) return new WP_Error('bk3d_3mf', 'Ugyldig 3MF.', ['status' => 400]);
		$up = wp_upload_dir(); $token = wp_generate_password(24, false, false);
		$dir = trailingslashit($up['basedir']) . 'bakkland-3d/' . $token; $url = trailingslashit($up['baseurl']) . 'bakkland-3d/' . $token;
		if (!wp_mkdir_p($dir)) return new WP_Error('bk3d_dir', 'Kunne ikke lagre filen.', ['status' => 500]);
		@file_put_contents($dir . '/index.php', '<?php // Stille.');
		$fn = sanitize_file_name((string) $r->get_param('file')); if (!preg_match('/\.3mf$/i', $fn)) $fn = 'del.3mf';
		if (file_put_contents($dir . '/' . $fn, $mf) === false) return new WP_Error('bk3d_save', 'Kunne ikke lagre filen.', ['status' => 500]);
		$name = sanitize_text_field((string) $r->get_param('name')) ?: '3D-del';
		$jobs = bk3d_jobs(); $id = 'jd-' . time() . '-' . wp_rand(100, 999);
		$jobs[$id] = ['post' => 0, 'item' => -1, 'name' => $name, 'file' => $url . '/' . $fn, 'quantity' => 1, 'status' => 'ventende', 'msg' => '', 'time' => time(), 'updated' => time()];
		bk3d_save_jobs($jobs);
		return ['ok' => true, 'id' => $id];
	}]);
	register_rest_route('bakkland3d/v1', '/agent/jobs/(?P<id>[A-Za-z0-9-]+)', ['methods' => 'POST', 'permission_callback' => 'bk3d_agent_ok', 'callback' => function ($r) {
		$jobs = bk3d_jobs(); $id = (string) $r['id'];
		if (!isset($jobs[$id])) return new WP_Error('bk3d_job', 'Ukjent jobb.', ['status' => 404]);
		$st = (string) $r->get_param('status');
		if (!in_array($st, ['henter', 'slicer', 'sender', 'ferdig', 'feil'], true)) return new WP_Error('bk3d_status', 'Ugyldig status.', ['status' => 400]);
		$jobs[$id]['status'] = $st; $jobs[$id]['msg'] = sanitize_text_field(substr((string) $r->get_param('msg'), 0, 300)); $jobs[$id]['updated'] = time();
		bk3d_save_jobs($jobs);
		return ['ok' => true];
	}]);
	register_rest_route('bakkland3d/v1', '/orders', ['methods' => 'POST', 'callback' => 'bk3d_receive', 'permission_callback' => function () {
		return is_user_logged_in() && bk3d_can_see();
	}]);
});

function bk3d_receive(WP_REST_Request $r) {
	$d = (array) $r->get_json_params();
	$in = is_array($d['customer'] ?? null) ? $d['customer'] : [];
	$c = [];
	foreach (['name', 'phone', 'email', 'type', 'companyName', 'organizationNumber'] as $k) $c[$k] = sanitize_text_field((string) ($in[$k] ?? ''));
	$c['email'] = sanitize_email($c['email']);
	$c['type'] = $c['type'] === 'company' ? 'company' : 'private';
	if ($c['name'] === '' || ($c['phone'] === '' && $c['email'] === '')) return new WP_Error('bk3d_customer', 'Oppgi navn og telefonnummer eller e-post.', ['status' => 400]);
	$items = is_array($d['items'] ?? null) ? array_values($d['items']) : [];
	if (!$items || count($items) > 20) return new WP_Error('bk3d_items', 'Legg mellom 1 og 20 3D-deler i handlekurven.', ['status' => 400]);

	$rid = preg_replace('/[^A-Za-z0-9-]/', '', (string) ($d['requestId'] ?? ''));
	if ($rid !== '') {
		$dup = get_posts(['post_type' => 'bk3d_order', 'post_status' => 'any', 'meta_key' => '_bk3d_request', 'meta_value' => $rid, 'fields' => 'ids', 'numberposts' => 1]);
		if ($dup) return ['received' => true, 'id' => (int) $dup[0]];
	}

	$up = wp_upload_dir();
	$token = wp_generate_password(24, false, false);
	$dir = trailingslashit($up['basedir']) . 'bakkland-3d/' . $token;
	$url = trailingslashit($up['baseurl']) . 'bakkland-3d/' . $token;
	if (!wp_mkdir_p($dir)) return new WP_Error('bk3d_dir', 'Kunne ikke lagre 3D-filene. Prøv igjen.', ['status' => 500]);
	@file_put_contents(dirname($dir) . '/index.php', '<?php // Stille.');
	@file_put_contents($dir . '/index.php', '<?php // Stille.');

	$clean = []; $files = []; $total = 0.0; $priced = false;
	foreach ($items as $n => $it) {
		$it = (array) $it;
		$bin = base64_decode((string) ($it['stl'] ?? ''), true);
		if ($bin === false || strlen($bin) < 84) return new WP_Error('bk3d_stl', 'En av 3D-filene mangler. Fjern delen og legg den i handlekurven på nytt.', ['status' => 400]);
		$fn = sanitize_file_name((string) ($it['fileName'] ?? 'del.stl'));
		if (!preg_match('/\.stl$/i', $fn)) $fn .= '.stl';
		$fn = ($n + 1) . '-' . $fn;
		if (file_put_contents($dir . '/' . $fn, $bin) === false) return new WP_Error('bk3d_save', 'Kunne ikke lagre 3D-filene. Prøv igjen.', ['status' => 500]);
		$files[] = $dir . '/' . $fn;
		// 3MF (åpnes rett i Bambu Studio) og eventuelt kundens bilde
		$file3mf = '';
		$mf = base64_decode((string) ($it['mf3'] ?? ''), true);
		if ($mf !== false && strlen($mf) > 22 && substr($mf, 0, 2) === 'PK') {
			$fn3 = preg_replace('/\.stl$/i', '.3mf', $fn);
			if (file_put_contents($dir . '/' . $fn3, $mf) !== false) { $files[] = $dir . '/' . $fn3; $file3mf = $url . '/' . $fn3; }
		}
		$photo = '';
		if (preg_match('#^data:image/jpeg;base64,([A-Za-z0-9+/=]+)$#', (string) ($it['photo'] ?? ''), $pm)) {
			$img = base64_decode($pm[1], true);
			if ($img !== false && strlen($img) < 5 * 1024 * 1024 && @getimagesizefromstring($img)) {
				$fnp = preg_replace('/\.stl$/i', '', $fn) . '-bilde.jpg';
				if (file_put_contents($dir . '/' . $fnp, $img) !== false) { $files[] = $dir . '/' . $fnp; $photo = $url . '/' . $fnp; }
			}
		}
		$qty = max(1, min(1000, (int) ($it['quantity'] ?? 1)));
		$price = (isset($it['price']) && is_numeric($it['price'])) ? round((float) $it['price'], 2) : null;
		if ($price !== null) { $total += $price * $qty; $priced = true; }
		$clean[] = [
			'name' => sanitize_text_field((string) ($it['name'] ?? '3D-del')),
			'summary' => sanitize_textarea_field((string) ($it['summary'] ?? '')),
			'quantity' => $qty, 'price' => $price, 'file' => $url . '/' . $fn, 'file3mf' => $file3mf, 'photo' => $photo,
			'design' => preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($it['design'] ?? '')),
		];
	}
	$notes = sanitize_textarea_field((string) ($d['notes'] ?? ''));
	$vinyl = max(0, (int) ($d['vinylOrderId'] ?? 0));

	$id = wp_insert_post(['post_type' => 'bk3d_order', 'post_status' => 'publish', 'post_title' => '3D-bestilling – ' . $c['name'], 'post_author' => get_current_user_id()], true);
	if (is_wp_error($id)) return $id;
	wp_update_post(['ID' => $id, 'post_title' => '3D-bestilling #' . $id . ' – ' . $c['name']]);
	update_post_meta($id, '_bk3d_customer', $c);
	update_post_meta($id, '_bk3d_items', $clean);
	update_post_meta($id, '_bk3d_notes', $notes);
	update_post_meta($id, '_bk3d_vinyl', $vinyl);
	update_post_meta($id, '_bk3d_request', $rid);
	update_post_meta($id, '_bk3d_total', $priced ? $total : '');
	update_post_meta($id, '_bk3d_dir', $dir);

	$lines = ['Ny 3D-bestilling #' . $id . ($vinyl ? ' (hører sammen med vinylbestilling #' . $vinyl . ')' : ''), '', 'Kunde: ' . $c['name'] . ($c['type'] === 'company' ? ' – ' . $c['companyName'] . ' ' . $c['organizationNumber'] : ''), 'Telefon: ' . $c['phone'], 'E-post: ' . $c['email'], ''];
	foreach ($clean as $k => $i) {
		$lines[] = ($k + 1) . '. ' . $i['name'] . ' – ' . $i['quantity'] . ' stk' . ($i['price'] !== null ? ', ca. ' . number_format_i18n($i['price'], 0) . ' kr per stk' : '');
		$lines[] = $i['summary'];
		if ($i['file3mf']) { $lines[] = '3MF: ' . $i['file3mf']; $lines[] = 'Åpne i Bambu Studio: ' . bk3d_bambu_link($i['file3mf']); }
		$lines[] = 'STL: ' . $i['file'];
		if ($i['photo']) $lines[] = 'Bilde fra kunden: ' . $i['photo'];
		$lines[] = '';
	}
	if ($priced) $lines[] = 'Veiledende sum 3D: ca. ' . number_format_i18n($total, 0) . ' kr';
	if ($notes !== '') { $lines[] = ''; $lines[] = 'Kommentar: ' . $notes; }
	$lines[] = '';
	$lines[] = 'Se bestillingen: ' . admin_url('post.php?post=' . $id . '&action=edit');
	$headers = $c['email'] ? ['Reply-To: ' . $c['name'] . ' <' . $c['email'] . '>'] : [];
	$small = array_sum(array_map('filesize', $files)) < 15 * 1024 * 1024;
	wp_mail(bk3d_email(), '3D-bestilling #' . $id . ' fra ' . $c['name'], implode("\n", $lines), $headers, $small ? $files : []);

	return ['received' => true, 'id' => (int) $id];
}

// Mobil: vis «3D-filer» (med «Send til printer») uten å måtte trykke på pilen i lista
add_action('admin_head', function () {
	$s = function_exists('get_current_screen') ? get_current_screen() : null;
	if (!$s || $s->post_type !== 'bk3d_order') return;
	echo '<style>@media screen and (max-width:782px){.post-type-bk3d_order .wp-list-table tr:not(.inline-edit-row):not(.no-items) td.column-bk3d_files{display:block!important;padding:4px 10px 10px 35%!important}.post-type-bk3d_order td.column-bk3d_files .button{margin:3px 0}}</style>';
});
