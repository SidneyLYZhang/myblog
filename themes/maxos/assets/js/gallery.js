/* maxos — photo lightbox. Loaded only on gallery album pages. The markup and
   labels are server-rendered; this file only swaps images and moves through
   the list. Without JavaScript the links open the full-size photos. */
(function () {
  'use strict';

  var dialog = document.getElementById('maxos-lightbox');
  var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-maxos-lightbox]'));
  if (!dialog || !triggers.length || typeof dialog.showModal !== 'function') return;

  var img = dialog.querySelector('[data-maxos-lightbox-img]');
  var caption = dialog.querySelector('[data-maxos-lightbox-caption]');
  var count = dialog.querySelector('[data-maxos-lightbox-count]');
  var closeBtn = dialog.querySelector('[data-maxos-lightbox-close]');
  var prevBtn = dialog.querySelector('[data-maxos-lightbox-prev]');
  var nextBtn = dialog.querySelector('[data-maxos-lightbox-next]');
  var counterTemplate = dialog.getAttribute('data-counter') || '{current} / {total}';
  var current = -1;

  function show(index) {
    var total = triggers.length;
    current = ((index % total) + total) % total;

    var trigger = triggers[current];
    img.src = trigger.getAttribute('data-full') || trigger.getAttribute('href') || '';
    img.alt = trigger.getAttribute('data-alt') || '';

    var text = trigger.getAttribute('data-caption') || '';
    caption.textContent = text;
    caption.hidden = !text;

    if (count) {
      count.textContent = counterTemplate
        .replace('{current}', String(current + 1))
        .replace('{total}', String(total));
    }
  }

  function open(index) {
    show(index);
    dialog.showModal();
  }

  function close() {
    if (dialog.open) dialog.close();
  }

  triggers.forEach(function (trigger, index) {
    trigger.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      open(index);
    });
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { show(current - 1); });
  nextBtn.addEventListener('click', function () { show(current + 1); });

  /* Arrow keys work while focus is inside the dialog; Esc is native. */
  dialog.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + 1);
    }
  });

  /* A click on the backdrop targets the dialog itself, not its frame. */
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) close();
  });
})();
