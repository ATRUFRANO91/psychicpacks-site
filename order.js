// Psychic Packs pack shop, shared by psychicpacks.com and read.psychicpacks.com.
// Shows the chosen pack, checks the question, then opens Stripe Checkout (or the free Daily pack).
// Without JavaScript the form still works: it goes to read.psychicpacks.com with the choice and question filled in.
(function () {
  var form = document.getElementById('order');
  if (!form) return;
  var api = form.getAttribute('data-api') || '';
  var from = form.getAttribute('data-from') || '';
  var dailyUrl = form.getAttribute('data-daily') || '/daily';
  var showPack = document.getElementById('show-pack');
  var caption = document.getElementById('table-caption');
  var askBox = document.getElementById('ask-question');
  var question = document.getElementById('question');
  var count = document.getElementById('count');
  var agree = document.getElementById('agree');
  var pay = document.getElementById('pay');
  var trust = document.getElementById('trust');
  var error = document.getElementById('error');
  var support = document.getElementById('support');
  var ALIAS = { celtic: 'bigquestion', three: 'love' };

  function selected() { return form.querySelector('input[name="kind"]:checked'); }
  function isFree(s) { return s && s.getAttribute('data-free') === '1'; }

  function buttonLabel() {
    var s = selected();
    if (!s) { pay.textContent = 'Choose a pack'; return; }
    pay.textContent = isFree(s) ? "Open today's free pack" : 'Get my ' + s.getAttribute('data-name') + ' pack for ' + s.getAttribute('data-price');
  }

  function show() {
    var s = selected();
    if (!s) return;
    var n = Number(s.getAttribute('data-cards'));
    if (showPack && showPack.getAttribute('src') !== s.getAttribute('data-art')) {
      showPack.classList.remove('swap');
      void showPack.offsetWidth;
      showPack.src = s.getAttribute('data-art');
      showPack.alt = 'The ' + s.getAttribute('data-name') + ' pack';
      showPack.classList.add('swap');
    }
    if (caption) {
      var label = s.nextElementSibling;
      caption.innerHTML = '';
      var strong = document.createElement('strong');
      strong.textContent = s.getAttribute('data-name') + ' pack';
      caption.appendChild(strong);
      caption.appendChild(document.createTextNode(', ' + n + (n === 1 ? ' card' : ' cards') + (isFree(s) ? ', free once a day.' : ', ' + s.getAttribute('data-price') + '.')));
    }
    if (askBox) askBox.hidden = isFree(s);
    if (trust) trust.textContent = isFree(s) ? 'One free card a day. No payment and no sign-up.'
      : 'Secure checkout with Stripe: card, Apple Pay, Google Pay or Cash App Pay. No account needed.';
    buttonLabel();
  }

  function choose(kind) {
    kind = ALIAS[kind] || kind;
    var input = form.querySelector('input[name="kind"][value="' + kind + '"]');
    if (input) { input.checked = true; show(); }
    return !!input;
  }

  // ?kind=love and ?q=... from links (YouTube, Etsy, the packs list) fill the form in.
  var params = new URLSearchParams(window.location.search);
  if (params.get('kind')) choose(params.get('kind'));
  if (params.get('q') && question && !question.value) question.value = params.get('q').slice(0, 300);

  function counted() { if (count && question) count.textContent = question.value.length; }
  if (question) question.addEventListener('input', counted);
  counted();
  form.addEventListener('change', function (e) { if (e.target && e.target.name === 'kind') show(); });
  show();

  // "Choose" links in the packs list pick the pack here instead of leaving the page.
  Array.prototype.forEach.call(document.querySelectorAll('[data-choose]'), function (link) {
    link.addEventListener('click', function (e) {
      if (!choose(link.getAttribute('data-choose'))) return;
      e.preventDefault();
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('ask').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (question && !isFree(selected())) setTimeout(function () { question.focus({ preventScroll: true }); }, 450);
    });
  });

  function fail(text) { error.textContent = text; error.hidden = false; pay.disabled = false; buttonLabel(); }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    error.hidden = true;
    support.hidden = true;
    var kind = selected();
    if (!kind) return fail('Choose a pack first.');
    if (isFree(kind)) { window.location.href = dailyUrl; return; }
    var q = question.value.trim();
    if (q.length > 0 && q.length < 3) { question.focus(); return fail('Type a little more, or leave the question empty.'); }
    if (!agree.checked) { agree.focus(); return fail('Tick the box to confirm you are 18 or older.'); }
    pay.disabled = true;
    pay.textContent = 'Opening secure checkout…';
    fetch(api + '/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: kind.value, question: q, agree: true, from: from })
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (data.url) { window.location.href = data.url; return; }
      if (data.support) {
        support.textContent = data.support;
        support.hidden = false;
        pay.disabled = false;
        buttonLabel();
        return;
      }
      fail(data.error || 'Checkout did not open. Try again.');
    }).catch(function () {
      // If the main site can't reach the checkout service, finish on the readings site instead.
      if (api) {
        window.location.href = api + '/?kind=' + encodeURIComponent(kind.value) + '&q=' + encodeURIComponent(q);
        return;
      }
      fail('Checkout did not open. Check your connection and try again.');
    });
  });
})();
