(() => {
    'use strict';
    const main = document.querySelector('#main-content');
    const announce = document.querySelector('#announcement');
    const storeKey = 'sakhi-basic:checkin:v1';
    const arrow = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5"/></svg>';
    function escapeText(value) {
        const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
    }
    function answersValid(answers, prompts, partial = false) {
        return Array.isArray(answers) && answers.length === prompts.length &&
            prompts.every((prompt, index) => {
                const answer = answers[index];
                return (partial && answer === null) ||
                    (Number.isInteger(answer) && answer >= 0 && answer < prompt.options.length);
            });
    }
    function readData() {
        const data = JSON.parse(document.querySelector('#sample-data').textContent);
        const { people, languages, questions, outcomes, initialRecords } = data;
        const text = value => typeof value === 'string' && value.trim() !== '';
        const unique = values => new Set(values).size === values.length;
        if (!Array.isArray(languages) || !languages.length || !languages.every(text) || !unique(languages)) {
            throw new Error('Invalid language list');
        }
        if (!Array.isArray(people) || !people.length || !people.every(p => p &&
            text(p.key) && text(p.name) && text(p.area) && Number.isInteger(p.age) &&
            p.age >= 18 && p.age <= 120 && languages.includes(p.language)) || !unique(people.map(p => p.key))) {
            throw new Error('Invalid fictional profiles');
        }
        if (!Array.isArray(questions) || !questions.length || !questions.every(q => q &&
            [q.topic, q.short, q.ask, q.help].every(text) && Array.isArray(q.options) &&
            q.options.length > 1 && q.options.every(text) && unique(q.options))) {
            throw new Error('Invalid questionnaire');
        }
        const nextSteps = questions.filter(q => q.id === 'requested-next-step');
        const names = { green: 'Green', yellow: 'Yellow', red: 'Red' };
        if (nextSteps.length !== 1 || !Array.isArray(outcomes) || outcomes.length !== 3 ||
            !outcomes.every(o => o && Object.hasOwn(names, o.key) && names[o.key] === o.name &&
                [o.choice, o.title, o.why, o.next].every(text)) || !unique(outcomes.map(o => o.key)) ||
            nextSteps[0].options.length !== outcomes.length ||
            !nextSteps[0].options.every(option => outcomes.some(o => o.choice === option))) {
            throw new Error('Invalid next-step mapping');
        }
        const peopleKeys = new Set(people.map(p => p.key));
        const recordValid = r => Boolean(r && Number.isSafeInteger(r.number) && r.number > 0 &&
            peopleKeys.has(r.person) && languages.includes(r.language) &&
            answersValid(r.answers, questions) && typeof r.reviewed === 'boolean' && typeof r.closed === 'boolean');
        if (!Array.isArray(initialRecords) || !initialRecords.every(recordValid) ||
            !unique(initialRecords.map(r => r.number))) {
            throw new Error('Invalid example records');
        }
        return { ...data, recordValid };
    }
    let data;
    try {
        data = readData();
    }
    catch {
        main.innerHTML = '<section class="empty"><h1>Sample data could not load</h1><p>Open a fresh copy of the demo. If you edited the sample data, check the JSON and rebuild the HTML files.</p></section>';
        return;
    }
    const { people, languages, questions, outcomes, initialRecords, recordValid } = data;
    const peopleByKey = new Map(people.map(p => [p.key, p]));
    const nextStepIndex = questions.findIndex(q => q.id === 'requested-next-step');
    const outcomesByChoice = new Map(outcomes.map(outcome => [outcome.choice, outcome]));
    const blank = () => ({ person: '', language: languages[0], consent: false, step: 0, answers: Array(questions.length).fill(null), result: null });
    const initial = () => ({ draft: blank(), records: initialRecords.map(r => ({ ...r, answers: [...r.answers] })) });
    let storageWorks = true;
    function restore() {
        let stored;
        try {
            stored = sessionStorage.getItem(storeKey);
            const checkKey = storeKey + ':availability';
            sessionStorage.setItem(checkKey, '1');
            sessionStorage.removeItem(checkKey);
        }
        catch {
            storageWorks = false;
        }
        try {
            const value = JSON.parse(stored || 'null');
            const d = value?.draft;
            if (!d || !Array.isArray(value.records) || !value.records.every(recordValid))
                return initial();
            if (!(peopleByKey.has(d.person) || d.person === '') || !languages.includes(d.language) || typeof d.consent !== 'boolean' || !answersValid(d.answers, questions, true))
                return initial();
            if (!Number.isInteger(d.step) || d.step < 0 || d.step >= questions.length || (d.result !== null && !value.records.some(r => r.number === d.result)))
                return initial();
            // Demo submissions start above the original seed range. Add missing sample
            // rows to older tabs without resetting their draft or changing reviews.
            const existingNumbers = new Set(value.records.map(record => record.number));
            const missingSamples = initialRecords.filter(record => !existingNumbers.has(record.number));
            value.records.push(...missingSamples.map(record => ({ ...record, answers: [...record.answers] })));
            return value;
        }
        catch {
            return initial();
        }
    }
    let state = restore();
    let selected = state.draft.result || state.records[0]?.number;
    let filter = 'all';
    let retained = null;
    function save() {
        try {
            sessionStorage.setItem(storeKey, JSON.stringify(state));
        }
        catch {
            storageWorks = false;
        }
    }
    function say(message) { announce.textContent = message; }
    function goto(name) {
        if (location.hash === '#' + name)
            render(true);
        else
            location.hash = name;
    }
    function screenRoute() {
        if (state.draft.result !== null)
            return 'result';
        return state.draft.person && state.draft.consent ? 'questionnaire' : 'register';
    }
    function newCheckin() {
        retained = null;
        state.draft = blank();
        save();
        goto('register');
    }
    function recordRef(r) { return 'SS–' + String(r.number).padStart(3, '0'); }
    function displayResult(r) {
        const choice = questions[nextStepIndex].options[r.answers[nextStepIndex]];
        return outcomesByChoice.get(choice);
    }
    function followStatus(r) {
        const category = displayResult(r).key;
        if (category === 'green')
            return 'Not requested';
        if (category === 'red')
            return r.reviewed ? 'Review complete' : 'Review requested';
        return r.closed ? 'Check-in complete' : 'Check-in requested';
    }
    function badge(r) {
        const o = displayResult(r);
        return `<span class="label label-${o.key}"><i aria-hidden="true"></i>${o.name}</span>`;
    }
    function pair(label, value) { return `<div class="pair"><dt>${escapeText(label)}</dt><dd>${escapeText(value)}</dd></div>`; }
    function answersSummary(r) { return `<dl class="summary-list">${questions.map((q, i) => pair(q.short, q.options[r.answers[i]])).join('')}</dl>`; }
    function header(section, title, lead) {
        return `<header class="section-header"><p class="eyebrow">${escapeText(section)}</p><h1>${escapeText(title)}</h1><p class="lead">${escapeText(lead)}</p></header>`;
    }
    function landing() {
        const example = initialRecords.find(record => record.person === 'meera') ?? initialRecords[0];
        const person = example ? peopleByKey.get(example.person) : null;
        const exampleChoice = example ? displayResult(example).choice : '';
        const draft = state.draft;
        let startLabel = 'Start screening';
        if (draft.result === null && draft.person) {
            startLabel = draft.consent
                ? `Continue check-in · Question ${draft.step + 1} of ${questions.length}`
                : 'Continue registration';
        }
        return `<section class="welcome"><div class="welcome-copy"><p class="eyebrow on-dark">Women’s community health &nbsp; / &nbsp; Concept preview</p>
      <h1>One check-in.<br><em>A clear next step.</em></h1><p>See how a woman’s own account can become a short, readable note for her ASHA worker.</p>
      <button class="button paper" id="start">${startLabel} ${arrow}</button></div>
      ${person ? `<div class="welcome-note"><div class="note-stack"><p class="paper-index">FIELD NOTE <span>EXAMPLE</span></p><h2>${escapeText(person.name)}’s check-in</h2>
        <p class="muted">${escapeText(person.age)} years · ${escapeText(person.area)}</p><hr><small>In her own words</small><blockquote>“${escapeText(exampleChoice)}”</blockquote>
        <div class="note-line">${badge(example)}<span>Requested next step</span></div></div></div>` : ''}</section>
      <section class="how"><header><p class="eyebrow">The walkthrough</p><h2>From participant to worker</h2></header><ol>
        <li><span>01</span><div><h3>Choose a sample patient</h3><p>Review fictional details and confirm demonstration consent.</p></div></li>
        <li><span>02</span><div><h3>Record her answers</h3><p>Answer five short prompts, one at a time.</p></div></li>
        <li><span>03</span><div><h3>Review the next step</h3><p>Read the illustrative result and open the worker’s register.</p></div></li></ol></section>
      <div class="note-foot"><span class="mark-line"></span><p>This demonstration does not diagnose PCOS or any other condition. There is no messaging, voice service or sensor connection.</p></div>`;
    }
    function registration() {
        const d = state.draft;
        const p = peopleByKey.get(d.person);
        return header('Participant check-in / Registration', 'Register a sample patient', 'Choose an invented profile. Do not enter real patient information.') +
            `<div class="split"><form id="registration" class="register-form"><fieldset><legend><span class="number">01</span> Basic details</legend>
        <label>Patient name<select id="person" required><option value="">Choose a fictional patient</option>${people.map(v => `<option value="${escapeText(v.key)}" ${v.key === d.person ? 'selected' : ''}>${escapeText(v.name)} (sample)</option>`).join('')}</select></label>
        <div class="input-grid"><label>Age in years<input id="age" readonly value="${escapeText(p?.age || '')}" placeholder="From sample profile"></label><label>Community area<input id="area" readonly value="${escapeText(p?.area || '')}" placeholder="From sample profile"></label></div>
        <label>Preferred language<select id="language">${languages.map(v => `<option ${v === d.language ? 'selected' : ''}>${escapeText(v)}</option>`).join('')}</select></label><small>Saved as a preference. This demonstration’s screens are in English.</small>
        </fieldset><fieldset><legend><span class="number">02</span> Demonstration consent</legend>
        <label class="checkbox"><input type="checkbox" id="consent" required ${d.consent ? 'checked' : ''}><span>I confirm this is a fictional profile and agree to use its sample details for this local check-in.</span></label></fieldset>
        <button class="button" type="submit">Continue to questionnaire ${arrow}</button></form>
      <aside class="margin-note"><p class="eyebrow">About this form</p><h2>A sample, not a signup</h2><p>Names, ages and areas come from a fixed demonstration list. No phone number, address or identity document is needed.</p><p>Nothing is sent to a healthcare worker or an external service.</p></aside></div>`;
    }
    function questionnaire() {
        const d = state.draft;
        const step = d.step;
        const q = questions[step];
        const p = peopleByKey.get(d.person);
        return `<div class="question-layout"><aside class="question-index"><p class="eyebrow">Participant check-in</p><p class="profile-title">${escapeText(p.name)}’s note</p><p class="muted">${escapeText(p.age)} years · ${escapeText(d.language)}</p>
      <ol>${questions.map((v, i) => `<li class="${i === step ? 'current' : i < step ? 'past' : ''}" ${i === step ? 'aria-current="step"' : ''}><span>${String(i + 1).padStart(2, '0')}</span>${escapeText(v.topic)}</li>`).join('')}</ol></aside>
      <section class="question-pane"><div class="progress-caption"><p class="eyebrow">${escapeText(q.topic)}</p><span>Question ${step + 1} of ${questions.length}</span></div>
      <progress value="${step + 1}" max="${questions.length}" aria-label="Questionnaire progress"></progress>
      <form id="question-form"><fieldset><legend><h1>${escapeText(q.ask)}</h1></legend><p class="helper">${escapeText(q.help)}</p><p id="question-message" class="validation-note" role="alert" hidden></p><div class="choices">${q.options.map((v, i) => `<label class="choice"><input type="radio" name="answer" value="${i}" required ${d.answers[step] === i ? 'checked' : ''}><span>${escapeText(v)}</span></label>`).join('')}</div></fieldset>
      <div class="question-actions"><button type="button" class="button alt" id="previous">${step === 0 ? 'Back to registration' : 'Back'}</button><button type="submit" class="button">${step === questions.length - 1 ? 'See demo result' : 'Next question'} ${arrow}</button></div></form></section></div>`;
    }
    function result() {
        const r = state.records.find(v => v.number === state.draft.result);
        const p = peopleByKey.get(r.person);
        const o = displayResult(r);
        return header('Participant check-in / Complete', 'Check-in result', `${escapeText(p.name)}’s questionnaire is complete. This entry is available in the local ASHA register.`) +
            `<div class="result-grid"><section class="result-panel ${o.key}"><p class="eyebrow">Illustrative workflow label</p><div class="result-label">${badge(r)}</div>
        <h2>${escapeText(o.title)}</h2><p>${escapeText(o.why)}</p><hr><h3>Suggested next step</h3><p>${escapeText(o.next)}</p><div class="result-actions"><button id="see-desk" class="button">Open ASHA desk ${arrow}</button><button id="new-checkin" class="link">Start another check-in</button></div></section>
      <section class="answers"><div class="section-line"><h2>Questionnaire summary</h2><span class="code">${recordRef(r)}</span></div><p class="muted">${escapeText(p.name)} · ${escapeText(p.age)} years · ${escapeText(r.language)}</p>${answersSummary(r)}</section></div>
      <div class="note-foot"><span class="mark-line"></span><p><b>Not a health risk assessment.</b> Green, Yellow and Red indicate the selected next step only. No medical score, diagnosis or urgency is calculated.</p></div>`;
    }
    function desk() {
        const rows = state.records;
        const visible = rows.filter(r => {
            const kind = displayResult(r).key;
            if (filter === 'unreviewed') return !r.reviewed;
            if (filter === 'followup') return kind === 'yellow' && !r.closed;
            if (filter === 'completed') return (kind === 'yellow' && r.closed) || (kind === 'red' && r.reviewed);
            return true;
        });
        const outsideFilter = retained === selected && selected != null && !visible.some(r => r.number === selected);
        const lastUpdated = outsideFilter ? rows.find(r => r.number === selected) : null;
        const active = lastUpdated || visible.find(r => r.number === selected) || visible[0];
        selected = active?.number;
        const openChecks = rows.filter(r => displayResult(r).key === 'yellow' && !r.closed).length;
        return `<header class="desk-head"><div><p class="eyebrow on-dark">Community worker / Sample register</p><h1>ASHA desk</h1><p>Review fictional check-ins and record a practice follow-up.</p></div><span class="desk-seal">Field<br>register</span></header>
      <dl class="metrics"><div><dt>Completed check-ins</dt><dd>${rows.length}</dd></div><div><dt>Awaiting review</dt><dd>${rows.filter(r => !r.reviewed).length}</dd></div><div><dt>Open check-ins requested</dt><dd>${openChecks}</dd></div></dl>
      <div class="desk-grid"><section><div class="section-line"><h2>Patient register</h2><label class="filter"><span class="sr">Filter records</span><select id="filter"><option value="all">All records</option><option value="unreviewed" ${filter === 'unreviewed' ? 'selected' : ''}>Awaiting review</option><option value="followup" ${filter === 'followup' ? 'selected' : ''}>Open check-in requests</option><option value="completed" ${filter === 'completed' ? 'selected' : ''}>Completed requests</option></select></label></div>
      ${visible.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Patient register table"><table><thead><tr><th>Patient</th><th>Age</th><th>Requested next step</th><th>Follow-up status</th></tr></thead><tbody>${visible.map(r => { const p = peopleByKey.get(r.person); return `<tr class="${active?.number === r.number ? 'chosen' : ''}"><td><button class="patient" data-select="${r.number}" aria-pressed="${active?.number === r.number}">${escapeText(p.name)}<small>${recordRef(r)}</small></button></td><td>${escapeText(p.age)}</td><td>${badge(r)}<small>${escapeText(displayResult(r).title)}</small></td><td>${followStatus(r)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty"><h3>No matching check-ins</h3><p>There are no records in this view.</p><button class="link" id="clear-filter">Show all records</button></div>'}
      <p class="table-tip">Select a patient name to read the sample note. Colors label the requested action only, not medical risk or urgency.</p></section>
      <aside class="detail" aria-label="Patient detail view">${active ? detail(active, Boolean(lastUpdated)) : '<p class="eyebrow">Patient detail</p><h2>No record selected</h2><p>Change the filter to see an entry.</p>'}</aside></div>
      <p class="privacy-line">${storageWorks ? 'Sample changes stay in this browser tab.' : 'Browser storage is unavailable. Changes last until this page is refreshed.'} No reminders or notifications are sent.</p>`;
    }
    function detail(r, outsideFilter) {
        const p = peopleByKey.get(r.person);
        return `<p class="eyebrow">Patient detail / ${recordRef(r)}</p><h2>${escapeText(p.name)}’s check-in</h2><p>${escapeText(p.age)} years · ${escapeText(p.area)} · ${escapeText(r.language)}</p>
      <div class="detail-rule"></div><dl class="worker-info">${pair('Requested next step', displayResult(r).name + ' · ' + displayResult(r).title)}${pair('Review', r.reviewed ? 'Reviewed' : 'Awaiting review')}${pair('Follow-up', followStatus(r))}</dl>
      ${outsideFilter ? '<p class="update-note">Update saved. This record no longer matches the active filter.</p>' : ''}
      <details><summary>Read questionnaire answers</summary>${answersSummary(r)}</details>
      <div class="detail-actions">${!r.reviewed ? '<button class="button alt" id="review">Mark reviewed</button>' : ''}${displayResult(r).key === 'yellow' && !r.closed ? '<button class="button alt" id="close-followup">Complete follow-up</button>' : ''}</div>`;
    }
    function render(focus = false) {
        let route = location.hash.slice(1) || 'home';
        if (route === 'main-content') {
            if (main.dataset.page) {
                main.focus();
                return;
            }
            route = 'home';
            focus = true;
        }
        if (!['home', 'register', 'questionnaire', 'result', 'asha'].includes(route))
            route = 'home';
        if (route === 'questionnaire' && (!state.draft.consent || !state.draft.person))
            route = 'register';
        if (route === 'questionnaire' && state.draft.result !== null)
            route = 'result';
        if (route === 'result' && state.draft.result === null)
            route = screenRoute();
        if (route === 'register' && state.draft.result !== null)
            route = 'result';
        if (location.hash && location.hash !== '#' + route)
            history.replaceState(null, '', '#' + route);
        const pages = { home: landing, register: registration, questionnaire, result, asha: desk };
        main.innerHTML = pages[route]();
        main.dataset.page = route;
        document.title = ({ home: 'Overview', register: 'Sample registration', questionnaire: 'Questionnaire', result: 'Check-in result', asha: 'ASHA desk' })[route] + ' · Sakhi-Sync';
        document.querySelector('#screen-nav').href = '#' + screenRoute();
        document.querySelectorAll('nav [data-nav]').forEach(a => {
            const current = a.dataset.nav === (route === 'home' ? 'home' : route === 'asha' ? 'asha' : 'screen');
            if (current)
                a.setAttribute('aria-current', 'page');
            else
                a.removeAttribute('aria-current');
        });
        bindPage(route);
        if (focus) {
            main.focus({ preventScroll: true });
            window.scrollTo(0, 0);
        }
    }
    function on(selector, type, fn) { main.querySelector(selector)?.addEventListener(type, fn); }
    function bindPage(route) {
        if (route === 'home') {
            on('#start', 'click', () => { if (state.draft.result !== null)
                newCheckin();
            else
                goto(screenRoute()); });
        }
        if (route === 'register') {
            on('#person', 'change', e => {
                const previous = peopleByKey.get(state.draft.person);
                const profile = peopleByKey.get(e.target.value);
                const nextKey = profile?.key || '';
                if (nextKey === state.draft.person) return;
                if (previous && state.draft.answers.some(answer => answer !== null)) {
                    const destination = profile ? profile.name : 'no sample patient';
                    const message = `Switch from ${previous.name} to ${destination}? This clears the unfinished answers. Cancel keeps the current check-in.`;
                    if (!window.confirm(message)) {
                        e.target.value = state.draft.person;
                        say('Patient unchanged. Your answers were kept.');
                        return;
                    }
                }
                // Replace the entire draft so no answer, consent or question index can cross patients.
                state.draft = blank();
                state.draft.person = nextKey;
                if (profile) state.draft.language = profile.language;
                main.querySelector('#age').value = profile?.age || '';
                main.querySelector('#area').value = profile?.area || '';
                main.querySelector('#language').value = state.draft.language;
                main.querySelector('#consent').checked = false;
                save();
            });
            on('#language', 'change', e => { state.draft.language = e.target.value; save(); });
            on('#consent', 'change', e => { state.draft.consent = e.target.checked; save(); });
            on('#registration', 'submit', e => { e.preventDefault(); if (!state.draft.person || !state.draft.consent)
                return; save(); goto('questionnaire'); });
        }
        if (route === 'questionnaire') {
            on('#question-form', 'change', e => { if (e.target.name === 'answer') {
                state.draft.answers[state.draft.step] = Number(e.target.value);
                main.querySelector('#question-message').hidden = true;
                save();
            } });
            on('#previous', 'click', () => { if (state.draft.step === 0) {
                goto('register');
                return;
            } state.draft.step--; save(); render(true); });
            on('#question-form', 'submit', e => {
                e.preventDefault();
                const d = state.draft;
                if (!Number.isInteger(d.answers[d.step]))
                    return;
                if (d.step < questions.length - 1) {
                    d.step++;
                    save();
                    render(true);
                    return;
                }
                if (!answersValid(d.answers, questions)) {
                    const missing = questions.findIndex((q, i) => !Number.isInteger(d.answers[i]) ||
                        d.answers[i] < 0 || d.answers[i] >= q.options.length);
                    d.step = missing >= 0 ? missing : 0;
                    save();
                    render(true);
                    const notice = main.querySelector('#question-message');
                    notice.hidden = false;
                    notice.textContent = `Question ${d.step + 1} still needs an answer. Complete it before viewing the result.`;
                    return;
                }
                if (d.result === null) {
                    const number = Math.max(100, ...state.records.map(r => r.number)) + 1;
                    state.records.unshift({ number, person: d.person, language: d.language, answers: [...d.answers], reviewed: false, closed: displayResult(d).key === 'green' });
                    d.result = number;
                    selected = number;
                    filter = 'all';
                    save();
                }
                goto('result');
            });
        }
        if (route === 'result') {
            on('#see-desk', 'click', () => {
                selected = state.draft.result;
                retained = null;
                filter = 'all';
                goto('asha');
            });
            on('#new-checkin', 'click', newCheckin);
        }
        if (route === 'asha') {
            on('#filter', 'change', e => { retained = null; filter = e.target.value; render(); main.querySelector('#filter')?.focus(); });
            on('#clear-filter', 'click', () => { retained = null; filter = 'all'; render(); main.querySelector('#filter')?.focus(); });
            main.querySelectorAll('[data-select]').forEach(button => button.addEventListener('click', () => {
                retained = null;
                selected = Number(button.dataset.select);
                render();
                const panel = main.querySelector('.detail');
                panel.setAttribute('tabindex', '-1');
                panel.focus({ preventScroll: true });
                if (matchMedia('(max-width:760px)').matches)
                    panel.scrollIntoView({ block: 'start' });
            }));
            function update(kind) {
                const r = state.records.find(v => v.number === selected);
                if (!r)
                    return;
                if (kind === 'review')
                    r.reviewed = true;
                else if (displayResult(r).key === 'yellow') {
                    r.closed = true;
                    r.reviewed = true;
                }
                retained = r.number;
                save();
                render();
                say(kind === 'review' ? 'Sample record marked reviewed.' : 'Sample follow-up complete.');
                main.querySelector('#filter')?.focus({ preventScroll: true });
            }
            on('#review', 'click', () => update('review'));
            on('#close-followup', 'click', () => update('followup'));
        }
    }
    document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
    window.addEventListener('hashchange', () => render(true));
    render();
})();
