/* Utilitários de cifra, usados pelo site e pelo admin. */
(function (g) {
  var NOTES_S = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var NOTES_B = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var IDX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, Fb: 4, 'E#': 5, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11, Cb: 11, 'B#': 0 };
  var CHORD = /^\(?[A-G][#b]?(?:maj|min|m|M|dim|aug|sus|add|°|º|\+|-)?[0-9]*(?:[#b+\-]?[0-9]+|\+|M|maj[0-9]*|sus[0-9]*|add[0-9]*|dim|aug|°|º)*(?:\([^)\s]*\))?(?:\/(?:[A-G][#b]?|[0-9]+))?\)?[,.]?$/;
  var FILLER = /^(\|+:?|:?\|+|x\d+|\d+x|[-–_.:()]+|\((x\d+|\d+x)\)|%|\/)$/i;
  var LABEL = /^(intro(d(u[cç][aã]o)?)?\.?|intr\.?|int\.?|solo|final|ponte|riff|tom|refr[aã]o|bis|repete)\s*:?\s*/i;

  function isChordToken(t) { return CHORD.test(t); }

  /* Uma linha é de cifra quando todos os pedaços são acordes (ou | x2 etc.) e há ao menos um acorde. */
  function isChordLine(line) {
    var s = line.replace(/\t/g, ' ').trim();
    if (!s) return false;
    s = s.replace(LABEL, '');
    var toks = s.split(/\s+/).filter(Boolean), n = 0;
    if (!toks.length) return false;
    for (var i = 0; i < toks.length; i++) {
      if (isChordToken(toks[i])) n++;
      else if (!FILLER.test(toks[i])) return false;
    }
    return n > 0;
  }

  function hasChords(text) {
    var lines = (text || '').split('\n'), n = 0;
    for (var i = 0; i < lines.length; i++) if (isChordLine(lines[i])) n++;
    return n >= 2;
  }

  /* Só a letra: tira as linhas de cifra e junta linhas em branco repetidas. */
  function lyricsOnly(text) {
    var out = [];
    (text || '').split('\n').forEach(function (l) {
      if (isChordLine(l)) return;
      var c = l.replace(/\t/g, ' ').replace(/\s{2,}/g, ' ').replace(/^_+|_+$/g, '').replace(/\s+_+\s*/g, ' ').trimEnd();
      if (!c.trim() && (!out.length || !out[out.length - 1].trim())) return;
      out.push(c.trim() ? c.trimStart() : '');
    });
    while (out.length && !out[out.length - 1].trim()) out.pop();
    return out.join('\n');
  }

  function shiftNote(n, st, flats) {
    var i = IDX[n];
    if (i === undefined) return n;
    var j = ((i + st) % 12 + 12) % 12;
    return (flats ? NOTES_B : NOTES_S)[j];
  }

  function transposeChord(ch, st, flats) {
    return ch.replace(/([A-G][#b]?)/g, function (m, n, off, s) {
      // só troca a nota raiz e o baixo (depois de "/"), não letras dentro de "add", "dim" etc.
      if (off > 0 && /[a-z]/i.test(s[off - 1]) && s[off - 1] !== '/') return m;
      return shiftNote(n, st, flats);
    });
  }

  /* Transpõe uma linha de cifra mantendo o alinhamento com a letra de baixo. */
  function transposeLine(line, st, flats) {
    var s = line.replace(/\t/g, '    '), out = '', pend = 0;
    var re = /\S+/g, last = 0, m;
    while ((m = re.exec(s))) {
      var gap = s.slice(last, m.index);
      if (pend > 0) { var cut = Math.min(pend, Math.max(0, gap.length - 1)); gap = gap.slice(cut); pend -= cut; }
      else if (pend < 0) { gap += ' '.repeat(-pend); pend = 0; }
      var tok = m[0], nt = isChordToken(tok) ? transposeChord(tok, st, flats) : tok;
      pend += nt.length - tok.length;
      out += gap + nt;
      last = m.index + tok.length;
    }
    return out;
  }

  function transpose(text, st, flats) {
    if (!st) return text;
    return (text || '').split('\n').map(function (l) { return isChordLine(l) ? transposeLine(l, st, flats) : l; }).join('\n');
  }

  function firstChord(text) {
    var lines = (text || '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      if (!isChordLine(lines[i])) continue;
      var toks = lines[i].replace(LABEL, '').trim().split(/\s+/);
      for (var j = 0; j < toks.length; j++) if (isChordToken(toks[j])) return toks[j].replace(/[(),.]/g, '');
    }
    return '';
  }

  g.Cifra = { isChordLine: isChordLine, hasChords: hasChords, lyricsOnly: lyricsOnly, transpose: transpose, transposeChord: transposeChord, firstChord: firstChord };
})(window);
