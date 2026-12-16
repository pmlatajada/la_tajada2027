(function () {
  function arrancarSinClave() {
    try {
      entryVerified = true;
      lockDialogOpen = false;
      canEdit = true;
      document.body.classList.remove('lock-open', 'readonly');
      hideLockOverlay();
      updateLockButton();
      startCloudAutoBackup();
      cloudDirty = true;
      setCloudStatus('pending', '☁ Auto-sync: subiendo…');
    } catch (err) { console.error('arrancarSinClave', err); }
  }
  window.addEventListener('load', function () { setTimeout(arrancarSinClave, 100); });
})();
