// Création des calculs et des astuces. Partagé entre le serveur et la page.

const int = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const RANGES = {
  facile: { sum: [2, 20], table: [2, 5], factor: [1, 10] },
  moyen: { sum: [10, 99], table: [2, 10], factor: [2, 10] },
  difficile: { sum: [100, 999], table: [11, 25], factor: [2, 9] },
};

/** Découpe un nombre : 238 donne [200, 30, 8]. */
const parts = (n) => [Math.floor(n / 100) * 100, Math.floor((n % 100) / 10) * 10, n % 10].filter(Boolean);

/** Enchaîne les étapes : « 47 + 30 = 77, puis 77 + 8 = 85 ». */
function chain(start, sign, steps) {
  let total = start;
  return steps.map((step) => {
    const from = total;
    total = sign === '+' ? total + step : total - step;
    return `${from} ${sign} ${step} = ${total}`;
  }).join(', puis ');
}

/** Explique une façon simple de trouver le résultat, qui termine toujours l'astuce. */
export function explain(a, operation, b) {
  if (operation === '×') {
    const result = a * b;
    if (a > 10) {
      const tens = Math.floor(a / 10) * 10;
      const units = a % 10;
      if (!units) return `${a / 10} × ${b} = ${(a / 10) * b}, donc ${a} × ${b} = ${result}`;
      return `${tens} × ${b} = ${tens * b} et ${units} × ${b} = ${units * b}. En tout : ${tens * b} + ${units * b} = ${result}`;
    }
    const other = (n) => (a === n ? b : a);
    const has = (n) => a === n || b === n;
    if (has(1)) return `Une seule fois ${other(1)}, c'est ${result}`;
    if (has(10)) return `${other(10)} fois une dizaine, c'est ${result}`;
    if (has(2)) return `C'est le double de ${other(2)} : ${other(2)} + ${other(2)} = ${result}`;
    if (has(9)) return `${other(9)} × 10 = ${other(9) * 10}, puis on enlève ${other(9)} : ${other(9) * 10} − ${other(9)} = ${result}`;
    if (has(5)) return `${other(5)} × 10 = ${other(5) * 10}, et la moitié, c'est ${result}`;
    return `${a} × ${b - 1} = ${a * (b - 1)}, puis on ajoute ${a} : ${a * (b - 1)} + ${a} = ${result}`;
  }
  // Petits nombres : on passe par la dizaine.
  const toTen = operation === '+' ? (10 - (a % 10)) % 10 : a % 10;
  if (b < 10 && toTen && toTen < b) return chain(a, operation, [toTen, b - toTen]);
  return chain(a, operation, parts(b));
}

export const withChoices = (question) => ({
  ...question,
  choices: shuffle([question.answer, ...shuffle([...question.wrong]).slice(0, 3)]),
});

/** Crée un calcul. `focus` limite à une compétence du carnet (« t7 », « plus »…). */
export function makeQuestion(level, focus = null) {
  const range = RANGES[level] ?? RANGES.moyen;
  const operation = { plus: '+', moins: '−' }[focus] ?? (focus ? '×' : pick(['+', '−', '×']));
  let a;
  let b;
  let answer;
  let skill;
  if (operation === '×') {
    if (focus === 'grand') [a, b] = [int(11, 25), int(2, 9)];
    else if (focus) [a, b] = [Number(focus.slice(1)), int(2, 10)];
    else [a, b] = [int(...range.table), int(...range.factor)];
    answer = a * b;
    skill = a > 10 ? 'grand' : `t${a}`;
  } else {
    a = int(...range.sum);
    b = int(...range.sum);
    if (operation === '−' && b > a) [a, b] = [b, a];
    answer = operation === '+' ? a + b : a - b;
    skill = operation === '+' ? 'plus' : 'moins';
  }

  // Fausses réponses plausibles : table voisine, retenue oubliée, petite erreur.
  const near = operation === '×'
    ? [answer + a, answer - a, answer + b, answer - b, answer + 1, answer - 1]
    : [answer + 10, answer - 10, answer + 1, answer - 1, answer + 2, answer - 2];
  const wrong = [...new Set(near)].filter((n) => n >= 0 && n !== answer);
  return withChoices({ text: `${a} ${operation} ${b}`, answer, skill, tip: explain(a, operation, b), wrong });
}
