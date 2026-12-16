<?php
session_start();

// Role Credentials (change passwords before deploying to a live PHP server)
define('ADMIN_USER', 'admin');
define('ADMIN_PASS', 'photobakery2026');

define('SUPER_ADMIN_USER', 'superadmin');
define('SUPER_ADMIN_PASS', 'superbakery2026');

$siteDataFile = __DIR__ . '/site-data.json';
$reelsFile    = __DIR__ . '/reels.json';
$imagesDir    = __DIR__ . '/assets/images';

function loadJson($path, $default = []) {
    if (is_file($path)) {
        $decoded = json_decode(file_get_contents($path), true);
        if (is_array($decoded)) return $decoded;
    }
    return $default;
}

function saveJson($path, $data) {
    return file_put_contents(
        $path,
        json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n"
    ) !== false;
}

function e($str) {
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}

// Handle Logout
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: admin.php');
    exit;
}

$loginError = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['action'] ?? '') === 'login') {
    $u = trim($_POST['username'] ?? '');
    $p = $_POST['password'] ?? '';
    if ($u === SUPER_ADMIN_USER && $p === SUPER_ADMIN_PASS) {
        $_SESSION['pb_admin'] = true;
        $_SESSION['pb_role']  = 'superadmin';
        header('Location: admin.php');
        exit;
    }
    if ($u === ADMIN_USER && $p === ADMIN_PASS) {
        $_SESSION['pb_admin'] = true;
        $_SESSION['pb_role']  = 'admin';
        header('Location: admin.php');
        exit;
    }
    $loginError = 'Invalid username or password.';
}

$isLoggedIn   = !empty($_SESSION['pb_admin']);
$isSuperAdmin = $isLoggedIn && (($_SESSION['pb_role'] ?? '') === 'superadmin');
$notice = '';
$error  = '';

if ($isLoggedIn && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    $siteData = loadJson($siteDataFile);
    $reels    = loadJson($reelsFile);

    if ($action === 'save_general') {
        if (!$isSuperAdmin) {
            $error = 'Access denied: Only Super Admin can edit Studio & Hero details.';
        } else {
            $fields = [
                'studioName', 'studioSub', 'heroKicker', 'heroLine1',
                'heroLine2Prefix', 'heroLine2Highlight', 'heroSubtitle',
                'aboutSub', 'whatsappNumber', 'whatsappDisplay',
                'address', 'facebookUrl', 'founderName', 'founderRole', 'founderBio'
            ];
            foreach ($fields as $f) {
                if (isset($_POST[$f])) {
                    $siteData[$f] = trim($_POST[$f]);
                }
            }
            if (saveJson($siteDataFile, $siteData)) {
                $notice = 'Studio details saved successfully.';
            } else {
                $error = 'Failed to write site-data.json.';
            }
        }
    } elseif ($action === 'save_events') {
        $titles = $_POST['event_title'] ?? [];
        $tags   = $_POST['event_tag'] ?? [];
        $descs  = $_POST['event_desc'] ?? [];
        $imgs   = $_POST['event_image'] ?? [];
        $files  = $_FILES['event_file'] ?? null;

        $newEvents = [];
        for ($i = 0; $i < count($titles); $i++) {
            $t = trim($titles[$i] ?? '');
            if ($t === '') continue;

            $imgPath = trim($imgs[$i] ?? 'assets/images/film-thumb-3.jpg');
            if ($files && !empty($files['name'][$i]) && $files['error'][$i] === UPLOAD_ERR_OK) {
                $ext = strtolower(pathinfo($files['name'][$i], PATHINFO_EXTENSION));
                if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                    $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', basename($files['name'][$i]));
                    $newName  = time() . '_ev' . $i . '_' . $safeName;
                    if (move_uploaded_file($files['tmp_name'][$i], $imagesDir . '/' . $newName)) {
                        $imgPath = 'assets/images/' . $newName;
                    }
                }
            }

            $newEvents[] = [
                'tag'         => trim($tags[$i] ?? 'Event'),
                'title'       => $t,
                'description' => trim($descs[$i] ?? ''),
                'image'       => $imgPath,
            ];
        }
        $siteData['events'] = $newEvents;
        if (saveJson($siteDataFile, $siteData)) {
            $notice = 'Events updated successfully.';
        } else {
            $error = 'Failed to save events.';
        }
    } elseif ($action === 'upload_photo' && !empty($_FILES['photo']['name'])) {
        $file = $_FILES['photo'];
        $ext  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            $error = 'Only JPG, PNG, or WEBP images are allowed.';
        } elseif ($file['error'] !== UPLOAD_ERR_OK) {
            $error = 'Upload failed (error code ' . $file['error'] . ').';
        } else {
            $newHash = md5_file($file['tmp_name']);
            $duplicateName = null;
            if (is_dir($imagesDir)) {
                foreach (scandir($imagesDir) as $existing) {
                    $ep = $imagesDir . '/' . $existing;
                    if (is_file($ep) && md5_file($ep) === $newHash) {
                        $duplicateName = $existing;
                        break;
                    }
                }
            }
            if ($duplicateName !== null) {
                $notice = "This exact photo already exists ({$duplicateName}) — skipped duplicate upload.";
            } else {
                $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', basename($file['name']));
                $target   = $imagesDir . '/' . time() . '_' . $safeName;
                if (move_uploaded_file($file['tmp_name'], $target)) {
                    $notice = 'Photo uploaded! Hero strip & gallery will show it automatically.';
                } else {
                    $error = 'Could not save uploaded file.';
                }
            }
        }
    } elseif ($action === 'delete_photo') {
        $filename = basename($_POST['filename'] ?? '');
        $target   = $imagesDir . '/' . $filename;
        if ($filename && is_file($target) && unlink($target)) {
            $notice = "Deleted {$filename}.";
        } else {
            $error = 'Could not delete selected photo.';
        }
    } elseif ($action === 'add_reel') {
        $driveId  = trim($_POST['drive_id'] ?? '');
        $title    = trim($_POST['reel_title'] ?? 'Wedding Reel');
        $subtitle = trim($_POST['reel_subtitle'] ?? 'New Upload');
        // Extract ID if user pasted full Google Drive URL
        if (preg_match('/\/d\/([a-zA-Z0-9_-]{25,40})/', $driveId, $m)) {
            $driveId = $m[1];
        }
        if ($driveId === '') {
            $error = 'Please enter a valid Google Drive File ID or URL.';
        } else {
            $reels[] = [
                'id'       => $driveId,
                'title'    => $title,
                'subtitle' => $subtitle,
                'poster'   => "https://drive.google.com/thumbnail?id={$driveId}&sz=w1000",
            ];
            if (saveJson($reelsFile, $reels)) {
                $notice = 'New Wedding Reel added to reels.json.';
            } else {
                $error = 'Failed to update reels.json.';
            }
        }
    } elseif ($action === 'delete_reel') {
        $idx = (int)($_POST['reel_index'] ?? -1);
        if (isset($reels[$idx])) {
            array_splice($reels, $idx, 1);
            if (saveJson($reelsFile, $reels)) {
                $notice = 'Reel removed from reels.json.';
            }
        }
    }
}

$siteData = loadJson($siteDataFile);
$reels    = loadJson($reelsFile);
$photos   = [];
if (is_dir($imagesDir)) {
    foreach (scandir($imagesDir) as $f) {
        if ($f === '.' || $f === '..') continue;
        $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
        if (in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            $photos[] = ['name' => $f, 'mtime' => filemtime($imagesDir . '/' . $f)];
        }
    }
    usort($photos, fn($a, $b) => $b['mtime'] <=> $a['mtime']);
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Panel — Samadhi Akash Photography | Photo Bakery</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #faf6f0;
      --surface: #ffffff;
      --warm: #f3ece2;
      --burgundy: #6e323a;
      --espresso: #2a1e1b;
      --muted: #72655e;
      --border: rgba(110, 50, 58, 0.16);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Plus Jakarta Sans", sans-serif;
      background: var(--bg);
      color: var(--espresso);
      line-height: 1.5;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 5vw;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .topbar h1 {
      font-family: "Cormorant Garamond", serif;
      font-size: 1.5rem;
      margin: 0;
      color: var(--burgundy);
    }
    .topbar-actions { display: flex; gap: 0.75rem; align-items: center; }
    .wrap { width: min(1100px, 92vw); margin: 2rem auto 4rem; }
    .login-box {
      max-width: 400px;
      margin: 6rem auto;
      background: var(--surface);
      border: 1px solid var(--border);
      padding: 2.2rem;
    }
    .login-box h2 {
      font-family: "Cormorant Garamond", serif;
      color: var(--burgundy);
      margin: 0 0 0.4rem;
      font-size: 1.9rem;
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }
    .tab-btn {
      padding: 0.55rem 1.15rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 500;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .tab-btn.active {
      background: var(--espresso);
      border-color: var(--espresso);
      color: #fff;
    }
    .panel { display: none; background: var(--surface); border: 1px solid var(--border); padding: 1.8rem; }
    .panel.active { display: block; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .field { margin-bottom: 1rem; }
    .field label {
      display: block;
      font-size: 0.72rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 0.35rem;
    }
    .field input, .field textarea {
      width: 100%;
      padding: 0.7rem 0.85rem;
      border: 1px solid var(--border);
      background: var(--bg);
      font-family: inherit;
      font-size: 0.92rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.65rem 1.35rem;
      border-radius: 999px;
      border: 1px solid var(--espresso);
      background: var(--espresso);
      color: #fff;
      font-size: 0.78rem;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      text-decoration: none;
    }
    .btn:hover { background: var(--burgundy); border-color: var(--burgundy); }
    .btn-outline { background: transparent; color: var(--espresso); }
    .btn-outline:hover { background: var(--espresso); color: #fff; }
    .btn-danger { background: #9e3b33; border-color: #9e3b33; padding: 0.35rem 0.8rem; font-size: 0.7rem; }
    .alert { padding: 0.85rem 1.1rem; margin-bottom: 1.25rem; border: 1px solid; font-size: 0.9rem; }
    .alert-ok { background: #edf7f1; border-color: #3a6b4c; color: #254d33; }
    .alert-err { background: #fdf0ef; border-color: #9e3b33; color: #7a2721; }
    .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 1rem; margin-top: 1.25rem; }
    .photo-item { border: 1px solid var(--border); background: var(--bg); overflow: hidden; }
    .photo-item img { width: 100%; height: 140px; object-fit: cover; display: block; }
    .photo-item-foot { padding: 0.55rem; display: flex; justify-content: space-between; align-items: center; gap: 0.4rem; }
    .photo-item-foot span { font-size: 0.7rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
    .event-edit-card { border: 1px solid var(--border); padding: 1rem; margin-bottom: 1rem; background: var(--bg); }
    .reel-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem; border: 1px solid var(--border); margin-bottom: 0.65rem; background: var(--bg); }
    @media (max-width: 700px) { .grid-2 { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
<?php if (!$isLoggedIn): ?>
  <div class="login-box">
    <h2>Admin Panel</h2>
    <p style="color:var(--muted);font-size:0.86rem;margin:0 0 1.4rem;">Samadhi Akash Photography &bull; Photo Bakery</p>
    <?php if ($loginError): ?>
      <div class="alert alert-err"><?= e($loginError) ?></div>
    <?php endif; ?>
    <form method="post">
      <input type="hidden" name="action" value="login" />
      <div class="field">
        <label for="username">Username</label>
        <input id="username" name="username" type="text" value="admin" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" placeholder="Enter password" required />
      </div>
      <button class="btn" type="submit" style="width:100%;">Sign In</button>
    </form>
  </div>
<?php else: ?>
  <header class="topbar">
    <h1>Photo Bakery &mdash; Site Admin</h1>
    <div class="topbar-actions">
      <span style="font-size:0.74rem;letter-spacing:0.08em;text-transform:uppercase;padding:0.35rem 0.75rem;border-radius:999px;background:var(--warm);color:var(--burgundy);border:1px solid var(--border);">
        <?= $isSuperAdmin ? 'Super Admin' : 'Admin' ?>
      </span>
      <a href="index.html" target="_blank" class="btn btn-outline">View Site &#8599;</a>
      <a href="admin.php?logout=1" class="btn">Logout</a>
    </div>
  </header>

  <main class="wrap">
    <?php if ($notice): ?><div class="alert alert-ok"><?= e($notice) ?></div><?php endif; ?>
    <?php if ($error): ?><div class="alert alert-err"><?= e($error) ?></div><?php endif; ?>

    <div class="tabs" role="tablist">
      <?php if ($isSuperAdmin): ?>
        <button class="tab-btn active" data-tab="general">Studio &amp; Hero</button>
      <?php endif; ?>
      <button class="tab-btn <?= $isSuperAdmin ? '' : 'active' ?>" data-tab="events">Events Cards</button>
      <button class="tab-btn" data-tab="photos">Photos (<?= count($photos) ?>)</button>
      <button class="tab-btn" data-tab="reels">Wedding Reels (<?= count($reels) ?>)</button>
    </div>

    <?php if ($isSuperAdmin): ?>
    <!-- General & Studio Details (Super Admin Only) -->
    <section class="panel active" id="tab-general">
      <form method="post">
        <input type="hidden" name="action" value="save_general" />
        <div class="grid-2">
          <div class="field">
            <label>Studio Name</label>
            <input name="studioName" value="<?= e($siteData['studioName'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Sub Brand</label>
            <input name="studioSub" value="<?= e($siteData['studioSub'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Hero Line 1</label>
            <input name="heroLine1" value="<?= e($siteData['heroLine1'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Hero Line 2 Prefix</label>
            <input name="heroLine2Prefix" value="<?= e($siteData['heroLine2Prefix'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Hero Circled Word</label>
            <input name="heroLine2Highlight" value="<?= e($siteData['heroLine2Highlight'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Hero Kicker</label>
            <input name="heroKicker" value="<?= e($siteData['heroKicker'] ?? '') ?>" />
          </div>
        </div>
        <div class="field">
          <label>Hero Subtitle</label>
          <textarea name="heroSubtitle" rows="2"><?= e($siteData['heroSubtitle'] ?? '') ?></textarea>
        </div>
        <div class="field">
          <label>About Statement Subtitle</label>
          <input name="aboutSub" value="<?= e($siteData['aboutSub'] ?? '') ?>" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label>WhatsApp Digits (no +)</label>
            <input name="whatsappNumber" value="<?= e($siteData['whatsappNumber'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>WhatsApp Display</label>
            <input name="whatsappDisplay" value="<?= e($siteData['whatsappDisplay'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Studio Address</label>
            <input name="address" value="<?= e($siteData['address'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Facebook URL</label>
            <input name="facebookUrl" value="<?= e($siteData['facebookUrl'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Founder Name</label>
            <input name="founderName" value="<?= e($siteData['founderName'] ?? '') ?>" />
          </div>
          <div class="field">
            <label>Founder Role</label>
            <input name="founderRole" value="<?= e($siteData['founderRole'] ?? '') ?>" />
          </div>
        </div>
        <div class="field">
          <label>Founder Bio</label>
          <textarea name="founderBio" rows="2"><?= e($siteData['founderBio'] ?? '') ?></textarea>
        </div>
        <button class="btn" type="submit">Save Studio Details</button>
      </form>
    </section>
    <?php endif; ?>

    <!-- Events Editor -->
    <section class="panel <?= $isSuperAdmin ? '' : 'active' ?>" id="tab-events">
      <form method="post" enctype="multipart/form-data">
        <input type="hidden" name="action" value="save_events" />
        <div id="eventsList">
          <?php foreach (($siteData['events'] ?? []) as $ev): ?>
            <div class="event-edit-card" style="display:grid;grid-template-columns:170px 1fr;gap:1.1rem;align-items:start;">
              <div>
                <img class="event-preview-img" src="<?= e($ev['image'] ?? 'assets/images/film-thumb-3.jpg') ?>" alt="Event preview" style="width:100%;height:120px;object-fit:cover;border:1px solid var(--border);margin-bottom:0.5rem;display:block;" />
                <input type="hidden" name="event_image[]" value="<?= e($ev['image'] ?? '') ?>" />
                <input type="file" name="event_file[]" accept=".jpg,.jpeg,.png,.webp" class="event-file-input" style="width:100%;font-size:0.72rem;" />
              </div>
              <div>
                <div class="grid-2">
                  <div class="field">
                    <label>Event Title</label>
                    <input name="event_title[]" value="<?= e($ev['title'] ?? '') ?>" required />
                  </div>
                  <div class="field">
                    <label>Badge Tag</label>
                    <input name="event_tag[]" value="<?= e($ev['tag'] ?? '') ?>" />
                  </div>
                </div>
                <div class="field">
                  <label>Description</label>
                  <input name="event_desc[]" value="<?= e($ev['description'] ?? '') ?>" />
                </div>
                <button type="button" class="btn btn-danger remove-event-btn">Remove Event</button>
              </div>
            </div>
          <?php endforeach; ?>
        </div>
        <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" id="addEventBtn">+ Add New Event</button>
          <button class="btn" type="submit">Save Events</button>
        </div>
      </form>
    </section>

    <!-- Photos Manager -->
    <section class="panel" id="tab-photos">
      <form method="post" enctype="multipart/form-data" style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;">
        <input type="hidden" name="action" value="upload_photo" />
        <input type="file" name="photo" accept=".jpg,.jpeg,.png,.webp" required />
        <button class="btn" type="submit">Upload New Photo</button>
      </form>
      <div class="photo-grid">
        <?php foreach ($photos as $p): ?>
          <div class="photo-item">
            <img src="assets/images/<?= e($p['name']) ?>" alt="<?= e($p['name']) ?>" loading="lazy" />
            <div class="photo-item-foot">
              <span title="<?= e($p['name']) ?>"><?= e($p['name']) ?></span>
              <form method="post" onsubmit="return confirm('Delete this photo?');">
                <input type="hidden" name="action" value="delete_photo" />
                <input type="hidden" name="filename" value="<?= e($p['name']) ?>" />
                <button class="btn btn-danger" type="submit">Delete</button>
              </form>
            </div>
          </div>
        <?php endforeach; ?>
      </div>
    </section>

    <!-- Wedding Reels Manager -->
    <section class="panel" id="tab-reels">
      <form method="post" class="grid-2" style="margin-bottom:1.5rem;padding-bottom:1.5rem;border-bottom:1px solid var(--border);">
        <input type="hidden" name="action" value="add_reel" />
        <div class="field">
          <label>Google Drive Link or File ID</label>
          <input name="drive_id" placeholder="https://drive.google.com/file/d/.../view" required />
        </div>
        <div class="field">
          <label>Reel Title</label>
          <input name="reel_title" placeholder="Wedding Reel 04" required />
        </div>
        <div class="field">
          <label>Subtitle</label>
          <input name="reel_subtitle" placeholder="Highlight Reel" />
        </div>
        <div class="field" style="display:flex;align-items:flex-end;">
          <button class="btn" type="submit">Add Wedding Reel</button>
        </div>
      </form>

      <?php foreach ($reels as $idx => $r): ?>
        <div class="reel-row">
          <div>
            <strong><?= e($r['title'] ?? 'Reel') ?></strong>
            <div style="font-size:0.78rem;color:var(--muted);"><?= e($r['subtitle'] ?? '') ?> &bull; ID: <?= e($r['id'] ?? '') ?></div>
          </div>
          <form method="post" onsubmit="return confirm('Remove this reel?');">
            <input type="hidden" name="action" value="delete_reel" />
            <input type="hidden" name="reel_index" value="<?= $idx ?>" />
            <button class="btn btn-danger" type="submit">Remove</button>
          </form>
        </div>
      <?php endforeach; ?>
    </section>
  </main>

  <script>
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      });
    });

    const wireEventCard = (card) => {
      const fileInput = card.querySelector('.event-file-input');
      const preview = card.querySelector('.event-preview-img');
      const removeBtn = card.querySelector('.remove-event-btn');
      if (fileInput && preview) {
        fileInput.addEventListener('change', () => {
          const f = fileInput.files && fileInput.files[0];
          if (f) preview.src = URL.createObjectURL(f);
        });
      }
      if (removeBtn) {
        removeBtn.addEventListener('click', () => card.remove());
      }
    };

    document.querySelectorAll('#eventsList .event-edit-card').forEach(wireEventCard);

    const addEventBtn = document.getElementById('addEventBtn');
    const eventsList = document.getElementById('eventsList');
    if (addEventBtn && eventsList) {
      addEventBtn.addEventListener('click', () => {
        const div = document.createElement('div');
        div.className = 'event-edit-card';
        div.style.cssText = 'display:grid;grid-template-columns:170px 1fr;gap:1.1rem;align-items:start;';
        div.innerHTML = `
          <div>
            <img class="event-preview-img" src="assets/images/film-thumb-3.jpg" alt="Event preview" style="width:100%;height:120px;object-fit:cover;border:1px solid var(--border);margin-bottom:0.5rem;display:block;" />
            <input type="hidden" name="event_image[]" value="assets/images/film-thumb-3.jpg" />
            <input type="file" name="event_file[]" accept=".jpg,.jpeg,.png,.webp" class="event-file-input" style="width:100%;font-size:0.72rem;" />
          </div>
          <div>
            <div class="grid-2">
              <div class="field">
                <label>Event Title</label>
                <input name="event_title[]" placeholder="NEW EVENT TITLE" required />
              </div>
              <div class="field">
                <label>Badge Tag</label>
                <input name="event_tag[]" value="Celebration" />
              </div>
            </div>
            <div class="field">
              <label>Description</label>
              <input name="event_desc[]" placeholder="Describe this event..." />
            </div>
            <button type="button" class="btn btn-danger remove-event-btn">Remove Event</button>
          </div>
        `;
        wireEventCard(div);
        eventsList.appendChild(div);
      });
    }
  </script>
<?php endif; ?>
</body>
</html>
