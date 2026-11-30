/**
 * 交流会のお礼メール作成。
 * 入力はこのページの中だけで文面にする。通信はしない。
 */
(function () {
  'use strict';

  var WHEN = { today: '本日は', yesterday: '昨日は', before: '先日は' };

  var NEXT = {
    formal: {
      none: '',
      greet: '改めてご挨拶に伺えればと存じます。その際はどうぞよろしくお願いいたします。',
      docs: 'お話しした件について、関連する資料をあらためてお送りいたします。',
      meet: 'よろしければ、近いうちに30分ほどお時間をいただけないでしょうか。ご都合のよい日時をいくつかお知らせいただけますと幸いです。',
      keep: '今後も情報交換をさせていただけましたら嬉しく存じます。'
    },
    soft: {
      none: '',
      greet: 'また改めてご挨拶させてください。',
      docs: 'お話しした件の資料を、あらためてお送りします。',
      meet: 'よければ近いうちに、30分ほどお話しできませんか。都合のよい日時を教えていただけると助かります。',
      keep: '今後も情報交換させていただけると嬉しいです。'
    }
  };

  /** 前後の空白を除く。 */
  function clean(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  /** 「佐藤様」「佐藤さん」と入れられても敬称が重ならないようにする。 */
  function bareName(value) {
    return clean(value).replace(/\s*(様|さま|さん|殿)$/, '');
  }

  /** 「〇〇の話」「〇〇について」と入れられても「〇〇の話のお話」にならないようにする。 */
  function bareTopic(value) {
    return clean(value).replace(/(のお話|の話|について|に関して)$/, '');
  }

  /**
   * 入力からお礼メールの件名と本文を作る。
   * @param {Object} input 相手・自分・会った場面・次にしたいこと・文の調子
   * @returns {{subject: string, body: string}}
   */
  function composeMail(input) {
    var tone = input.tone === 'soft' ? 'soft' : 'formal';
    var theirCompany = clean(input.theirCompany);
    var theirName = bareName(input.theirName) || '（お相手のお名前）';
    var event = clean(input.event);
    var when = WHEN[input.when] || WHEN.today;
    var topic = bareTopic(input.topic);
    var next = NEXT[tone][input.next] || '';
    var myCompany = clean(input.myCompany);
    var typedName = clean(input.myName);
    var myName = typedName || '（あなたの名前）';

    // 件名は相手の受信箱に残るので、名前が空のときは目印を入れず、分かる分だけ添える
    var signed = tone === 'formal'
      ? [myCompany, typedName].filter(Boolean).join(' ')
      : typedName;
    var sign = signed ? '（' + signed + '）' : '';

    var subject;
    if (tone === 'formal') {
      subject = event
        ? '【お礼】' + event + 'でのご挨拶' + sign
        : '【お礼】ご挨拶の機会をいただきありがとうございました' + sign;
    } else {
      subject = event
        ? event + 'ではありがとうございました' + sign
        : '先日はありがとうございました' + sign;
    }

    var lines = [];
    if (theirCompany) lines.push(theirCompany);
    lines.push(theirName + '様', '');

    var from = myCompany ? myCompany + 'の' + myName : myName;
    if (tone === 'formal') {
      lines.push(when + (event ? event + 'にて' : '') + 'ご挨拶させていただきました、' + from + 'です。');
      lines.push('お忙しいところ、お時間をいただきありがとうございました。');
      if (topic) lines.push(theirName + '様から伺った' + topic + 'のお話が、特に印象に残っております。');
    } else {
      lines.push(when + (event ? event + 'で' : '') + 'お話しした、' + from + 'です。');
      lines.push('楽しい時間をありがとうございました。');
      if (topic) lines.push(topic + 'のお話、とても面白く聞かせていただきました。');
    }
    if (next) lines.push('', next);
    lines.push('', tone === 'formal' ? '今後ともどうぞよろしくお願いいたします。' : 'これからもどうぞよろしくお願いします。');
    lines.push('', '――――――――――');
    if (myCompany) lines.push(myCompany);
    lines.push(myName);

    return { subject: subject, body: lines.join('\n') };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { composeMail: composeMail };
  }
  if (typeof document === 'undefined') return;

  var STORE_KEY = 'card-ledger-mail-self';
  var form = document.getElementById('mail-form');
  var subjectOut = document.getElementById('out-subject');
  var bodyOut = document.getElementById('out-body');
  var status = document.getElementById('copy-status');
  var mailto = document.getElementById('open-mail');
  var remember = document.getElementById('remember');

  function readForm() {
    var data = new FormData(form);
    var input = {};
    data.forEach(function (value, key) { input[key] = value; });
    return input;
  }

  function saveSelf() {
    try {
      if (remember.checked) {
        localStorage.setItem(STORE_KEY, JSON.stringify({
          myCompany: form.elements.myCompany.value,
          myName: form.elements.myName.value
        }));
      } else {
        localStorage.removeItem(STORE_KEY);
      }
    } catch (e) { /* 保存できない環境では覚えないだけにする */ }
  }

  function loadSelf() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (!saved) return;
      form.elements.myCompany.value = saved.myCompany || '';
      form.elements.myName.value = saved.myName || '';
      remember.checked = true;
    } catch (e) { /* 読めないときは空のまま */ }
  }

  function render() {
    var mail = composeMail(readForm());
    subjectOut.textContent = mail.subject;
    bodyOut.textContent = mail.body;
    mailto.href = 'mailto:?subject=' + encodeURIComponent(mail.subject) +
      '&body=' + encodeURIComponent(mail.body.replace(/\n/g, '\r\n'));
    status.textContent = '';
  }

  function copy(text, label) {
    var done = function () { status.textContent = label + 'をコピーしました'; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, label, done); });
    } else {
      fallbackCopy(text, label, done);
    }
  }

  function fallbackCopy(text, label, done) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    if (ok) done(); else status.textContent = label + 'をコピーできませんでした。文面を長押しして選んでください';
  }

  loadSelf();
  form.addEventListener('input', function (event) {
    render();
    if (event.target.name === 'myCompany' || event.target.name === 'myName') saveSelf();
  });
  form.addEventListener('change', function (event) {
    if (event.target === remember) { saveSelf(); return; }
    render();
  });
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  document.getElementById('copy-subject').addEventListener('click', function () { copy(subjectOut.textContent, '件名'); });
  document.getElementById('copy-body').addEventListener('click', function () { copy(bodyOut.textContent, '本文'); });
  render();
})();
