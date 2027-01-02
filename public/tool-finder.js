(function () {
  "use strict";
  var root = document.getElementById("tf-app");
  if (!root) return;
  var QUESTIONS = [
    { key: "goal", title: "What do you want to do?", options: [
      ["write", "Write"], ["images", "Make images"], ["study", "Study or learn"], ["work", "Work or office"],
      ["code", "Code"], ["video", "Video or voice"], ["everyday", "Everyday life"] ] },
    { key: "skill", title: "How much have you used AI?", options: [
      ["new", "New to AI"], ["some", "Some use"], ["comfortable", "Comfortable"] ] },
    { key: "device", title: "What will you use it on?", options: [
      ["phone", "Phone only"], ["computer", "Computer"] ] },
    { key: "lang", title: "Which language do you prefer?", options: [
      ["english", "English"], ["indian", "Hindi or another Indian language"] ] }
  ];
  var data = null;
  var answers = {};
  var step = 0;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function valid(key, v) {
    for (var i = 0; i < QUESTIONS.length; i++) {
      if (QUESTIONS[i].key !== key) continue;
      for (var j = 0; j < QUESTIONS[i].options.length; j++) if (QUESTIONS[i].options[j][0] === v) return true;
    }
    return false;
  }
  function readUrl() {
    var p = new URLSearchParams(location.search);
    var a = {};
    var complete = true;
    QUESTIONS.forEach(function (q) {
      var v = p.get(q.key);
      if (v && valid(q.key, v)) a[q.key] = v; else complete = false;
    });
    return { answers: a, complete: complete };
  }
  function shareUrl() {
    var p = new URLSearchParams();
    QUESTIONS.forEach(function (q) { p.set(q.key, answers[q.key]); });
    return location.origin + "/tool-finder?" + p.toString();
  }
  function setUrl(url) {
    try { history.pushState(null, "", url); } catch (e) {}
  }

  function progress(n) {
    return '<p class="tf-progress muted">Question ' + n + ' of 4</p><div class="tf-bar" aria-hidden="true"><span style="width:' + (n * 25) + '%"></span></div>';
  }

  function renderQuestion() {
    var q = QUESTIONS[step];
    var html = progress(step + 1) + '<h2 class="tf-q" id="tf-q" tabindex="-1">' + esc(q.title) + '</h2><div class="tf-options" role="group" aria-labelledby="tf-q">';
    q.options.forEach(function (o) {
      var sel = answers[q.key] === o[0] ? " tf-selected" : "";
      html += '<button type="button" class="tf-option' + sel + '" data-key="' + q.key + '" data-value="' + o[0] + '">' + esc(o[1]) + '</button>';
    });
    html += '</div><div class="tf-nav">';
    if (step > 0) html += '<button type="button" class="tf-back" data-action="back">← Back</button>';
    html += '</div>';
    root.innerHTML = html;
    var h = document.getElementById("tf-q");
    if (h && step > 0) h.focus({ preventScroll: true });
  }

  function pick(goal, device, skill) {
    var p = data.picks[goal];
    var best = p.best;
    var alts = p.alternates.slice();
    if (goal === "code") {
      if (device === "computer" && skill === "comfortable") {
        best = "copilotgh";
        alts = ["chatgpt", "claude"];
      } else if (device === "phone") {
        alts = ["claude", "gemini"];
      }
    }
    return { best: best, alternates: alts };
  }

  function whyFor(goal, id, device, skill) {
    var why = data.picks[goal].why[id] || "";
    if (goal === "code" && id === "gemini" && device === "phone") why = "Another free chat assistant you can use on a phone to explain code or write small examples.";
    if (skill === "new" && (id === "chatgpt" || id === "gemini")) why += " A good first tool if you are new to AI.";
    return why;
  }

  function toolCard(goal, id, rank, device, skill) {
    var t = data.tools[id];
    var cat = data.goals[goal].category;
    var prompt = data.picks[goal].prompts[id] || "";
    if (id === "gemini" && goal === "code") prompt = "Explain this code in simple words and tell me what it does. Code: [paste code]";
    var label = rank === 0 ? "Best free tool for you" : "Alternative " + rank;
    var html = '<article class="card tf-card' + (rank === 0 ? " tf-best" : "") + '">';
    html += '<p class="tf-rank">' + label + '</p>';
    html += '<h3>' + esc(t.name) + '</h3>';
    html += '<p><b>Why it fits:</b> ' + esc(whyFor(goal, id, device, skill)) + '</p>';
    html += '<p><b>What&#x27;s free:</b> ' + esc(t.free) + '</p>';
    html += '<p><a class="btn" href="' + esc(t.url) + '" target="_blank" rel="noopener">Open ' + esc(t.name) + ' ↗</a></p>';
    if (prompt) {
      html += '<div class="tf-prompt"><p><b>Starter prompt</b></p><p class="tf-prompt-text" id="tf-prompt-' + esc(id) + '">' + esc(prompt) + '</p>';
      html += '<button type="button" class="tf-copy" data-action="copy-prompt" data-target="tf-prompt-' + esc(id) + '">Copy prompt</button></div>';
    }
    html += '<p class="tf-cat">More ideas: <a href="' + esc(cat.href) + '">' + esc(cat.label) + ' →</a></p>';
    html += '<p class="muted tf-src">Free-plan source: <a href="' + esc(t.freeSource) + '" target="_blank" rel="noopener">official pricing page</a></p>';
    html += '</article>';
    return html;
  }

  function renderResult(updateUrl) {
    var goal = answers.goal;
    var r = pick(goal, answers.device, answers.skill);
    var summary = [data.goals[goal].label, data.skills[answers.skill], data.devices[answers.device], data.langs[answers.lang]];
    var html = '<p class="tf-progress muted">Your answers</p><ul class="tf-answers">';
    summary.forEach(function (s) { html += '<li>' + esc(s) + '</li>'; });
    html += '</ul>';
    html += '<h2 class="tf-q" id="tf-q" tabindex="-1">Your best free AI tool</h2>';
    if (answers.lang === "indian") {
      html += '<p class="muted">You picked Hindi or another Indian language. These are general AI tools; check in the tool itself how well it handles your language.</p>';
    }
    if (answers.device === "phone") {
      html += '<p class="muted">You use a phone only, so these picks work in a phone browser or app.</p>';
    }
    html += '<div class="tf-results">';
    html += toolCard(goal, r.best, 0, answers.device, answers.skill);
    r.alternates.forEach(function (id, i) { html += toolCard(goal, id, i + 1, answers.device, answers.skill); });
    html += '</div>';
    html += '<p class="muted freshness">Last checked <time datetime="' + esc(data.lastVerified) + '">' + esc(data.lastVerifiedLabel) + '</time>. Free plans change, so confirm on the tool&#x27;s own pricing page.</p>';
    html += '<div class="tf-actions"><button type="button" class="btn" data-action="share">Share my result</button> <button type="button" class="tf-back" data-action="restart">Start again</button></div>';
    html += '<p class="tf-status" id="tf-status" role="status" aria-live="polite"></p>';
    html += '<p class="tf-shareurl" id="tf-shareurl" hidden></p>';
    root.innerHTML = html;
    if (updateUrl) setUrl(shareUrl());
    var h = document.getElementById("tf-q");
    if (h) h.focus({ preventScroll: true });
  }

  function status(msg) {
    var s = document.getElementById("tf-status");
    if (s) s.textContent = msg;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("copy failed"));
    });
  }

  function share() {
    var url = shareUrl();
    var title = "My AI Tool Finder result";
    var text = "I found my best free AI tool with the AI Starter Kit Tool Finder.";
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).then(function () { status("Shared."); }, function (err) {
        if (err && err.name === "AbortError") return;
        fallbackCopy(url);
      });
    } else {
      fallbackCopy(url);
    }
  }
  function fallbackCopy(url) {
    copyText(url).then(function () { status("Link copied. Paste it anywhere to share your result."); }, function () {
      status("Copy this link to share your result:");
      var box = document.getElementById("tf-shareurl");
      if (box) { box.hidden = false; box.textContent = url; }
    });
  }

  root.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    if (btn.classList.contains("tf-option")) {
      answers[btn.getAttribute("data-key")] = btn.getAttribute("data-value");
      if (step < QUESTIONS.length - 1) { step++; renderQuestion(); }
      else renderResult(true);
      return;
    }
    var action = btn.getAttribute("data-action");
    if (action === "back") { if (step > 0) step--; renderQuestion(); }
    else if (action === "restart") {
      answers = {}; step = 0;
      setUrl("/tool-finder");
      renderQuestion();
    } else if (action === "share") share();
    else if (action === "copy-prompt") {
      var el = document.getElementById(btn.getAttribute("data-target"));
      if (!el) return;
      copyText(el.textContent).then(function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy prompt"; }, 1500); },
        function () { btn.textContent = "Select and copy the text"; });
    }
  });

  window.addEventListener("popstate", function () { start(); });

  function start() {
    var r = readUrl();
    answers = r.answers;
    if (r.complete) renderResult(false);
    else {
      step = 0;
      while (step < QUESTIONS.length - 1 && answers[QUESTIONS[step].key]) step++;
      renderQuestion();
    }
  }

  fetch("/tool-finder-data.json", { credentials: "same-origin" })
    .then(function (res) { if (!res.ok) throw new Error("bad status"); return res.json(); })
    .then(function (json) {
      if (!json || !json.tools || !json.picks) throw new Error("bad data");
      data = json;
      start();
    })
    .catch(function () {
      root.innerHTML = '<p>Couldn&#x27;t load the quiz right now, please try again. Meanwhile, browse <a href="/tools">AI tools</a>.</p>';
    });
})();
