// As línguas do jogo: a tradução, os plurais, a escolha automática e as letras de cada alfabeto.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const { run, context } = boot(SCREENS.desktop),
  call = (code, ...values) => {
    context.__values = values;
    return run(`(${code})(...__values)`);
  };
const inTongue = (code, work) => {
  run(`speak('${code}')`);
  try {
    return work();
  } finally {
    run(`speak('pt')`);
  }
};
run(
  `addLanguage('zz', { name: 'ZZ', plural: 'ru', texts: { 'COMEÇAR': 'BEGIN', 'FALTAM {n} OVOS': { one: '{n} EGGA', few: '{n} EGGB', many: '{n} EGGC', other: '{n} EGGD' }, 'PRÊMIO: {name}': '{name} IS THE PRIZE', 'COROA': 'CROWN' } })`,
);
const say = (text, values) => call('say', text, values);

describe('tradução', () => {
  test('o texto em português é a chave; sem tradução, sai ele mesmo', () => {
    assert.equal(say('COMEÇAR'), 'COMEÇAR');
    inTongue('zz', () => {
      assert.equal(say('COMEÇAR'), 'BEGIN');
      assert.equal(say('OUTRA COISA'), 'OUTRA COISA');
    });
  });
  test('os valores entram no lugar deles, e nome dentro de frase também se traduz', () => {
    assert.equal(say('PRÊMIO: {name}', { name: 'COROA' }), 'PRÊMIO: COROA');
    inTongue('zz', () => assert.equal(say('PRÊMIO: {name}', { name: 'COROA' }), 'CROWN IS THE PRIZE'));
    assert.equal(say('{a} DE {b}', { a: 0, b: 30 }), '0 DE 30');
  });
  test('cada quantidade usa o plural da língua', () => {
    inTongue('zz', () =>
      assert.deepEqual(
        [1, 3, 5, 21, 22, 25].map((n) => say('FALTAM {n} OVOS', { n })),
        ['1 EGGA', '3 EGGB', '5 EGGC', '21 EGGA', '22 EGGB', '25 EGGC'],
      ),
    );
  });
  test('língua que não existe não quebra nada: vale o português', () => {
    inTongue('klingon', () => assert.equal(say('COMEÇAR'), 'COMEÇAR'));
  });
  test('o texto falado fica em minúsculas com as regras da língua', () => {
    inTongue('tr', () => {
      assert.equal(call('lowerCase', 'YIĞIN İLE'), 'yığın ile');
      assert.equal(call('sentenceCase', 'YIĞIN'), 'Yığın');
    });
    assert.equal(call('lowerCase', 'AÇÃO'), 'ação');
  });
  test('número quebrado sai com o sinal da língua', () => {
    assert.equal(call('sayTenths', 1.25), '1,3');
    inTongue('zz', () => assert.equal(call('sayTenths', 0.4), '0,4'));
  });
});

describe('escolha da língua', () => {
  const pick = (...tags) => call('tongueFor', tags, ['pt', 'en', 'es', 'no', 'zh-Hans', 'zh-Hant', 'ja']);
  test('vale a primeira do navegador que o jogo fala; sem nenhuma, inglês', () => {
    assert.equal(pick('pt-BR'), 'pt');
    assert.equal(pick('es-MX', 'en'), 'es');
    assert.equal(pick('eu', 'es-ES'), 'es');
    assert.equal(pick('ar', 'th'), 'en');
    assert.equal(pick(), 'en');
    assert.equal(pick('EN-us'), 'en');
  });
  test('as duas escritas do chinês e as duas do norueguês', () => {
    for (const tag of ['zh-TW', 'zh-HK', 'zh-Hant-TW', 'zh-hant']) assert.equal(pick(tag), 'zh-Hant', tag);
    for (const tag of ['zh', 'zh-CN', 'zh-Hans-SG']) assert.equal(pick(tag), 'zh-Hans', tag);
    for (const tag of ['nb-NO', 'nn', 'no']) assert.equal(pick(tag), 'no', tag);
  });
  test('sem navegador que diga a língua, português', () => {
    assert.equal(run('nativeTongue()'), 'pt');
  });
});

describe('letras', () => {
  const alphabets = {
    'europeu ocidental': 'ÁÀÂÃÄÅÆÇÉÈÊËÍÌÎÏÑÓÒÔÕÖØŒÚÙÛÜÝŸ¿¡«»„“”‘’',
    'europeu central': 'ĄĆČĎĘĚŁĹĽŃŇŐŘŔŚŠŞŤŢŮŰŹŻŽĂȘȚĐ',
    turco: 'ÇĞIİÖŞÜ',
    báltico: 'ĀĒĪŪĢĶĻŅĖĮŲ',
    russo: 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
    ucraniano: 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ',
    grego: 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ',
  };
  for (const [name, letters] of Object.entries(alphabets))
    test(`${name}: toda letra tem desenho, e não há duas iguais que não sejam a mesma letra`, () => {
      const shapes = new Map();
      for (const letter of letters) {
        const shape = run(`GLYPHS['${letter}'] ? [...GLYPHS['${letter}'].pixels].join('') : null`);
        assert.ok(shape?.includes('1'), `falta ${letter}`);
        assert.ok(!shapes.has(shape), `${letter} igual a ${shapes.get(shape)}`);
        shapes.set(shape, letter);
      }
    });
  test('nenhuma letra passa da largura e da altura dela', () => {
    const wide = run(
      `Object.entries(FONT).filter(([, rows]) => rows.length !== 7 || rows.some((row) => row.length > LETTER_ADVANCE || row.length !== rows[0].length)).map(([letter]) => letter)`,
    );
    assert.deepEqual([...wide], []);
  });
});

describe('quebra de linha sem espaços', () => {
  const pieces = (text) => inTongue('ja', () => [...run(`piecesOf('${text}')`)].map(({ part }) => part));
  test('uma palavra comprida de hiragana pode começar linha; as terminações, não', () => {
    assert.deepEqual(pieces('速くもっと高く'), ['速く', 'もっと', '高く']);
    assert.deepEqual(pieces('卵を隠れ家へ運ぼう'), ['卵を', '隠れ家へ', '運ぼう']);
  });
  test('depois da vírgula a linha sempre pode quebrar', () => {
    const parts = pieces('走って、もっと、すぐに');
    assert.ok(
      parts.every((part) => !/、./.test(part)),
      parts.join(' | '),
    );
  });
  test('pontuação e letra pequena não começam linha', () => {
    for (const part of pieces('急げ！ 「卵」を取った。チョコ、ジャンプ…'))
      assert.doesNotMatch(part, /^[、。！」…っゃゅょッャュョー]/);
  });
  test('o texto sai inteiro', () => {
    for (const text of ['一度も転ばずに', '走って、もっと、すぐに', '急げ！「卵」を取った。'])
      assert.equal(pieces(text).join(''), text);
  });
});
