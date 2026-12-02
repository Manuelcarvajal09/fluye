// Prueba rápida del margen de error de las respuestas escritas: npx tsx scripts/qa/respuestas.mts
import { gradeAnswer } from "../../src/lib/answer";

const T = "I am going to call my mom";
const tries = ["I'm going to call my mom", "im going to call my mom", "I'm gonna call my mom", "im goin to call my mom", "in gonna call my mom", "i going to call my mom", "I am going to call mom", "I am going to eat my mom", "I am not going to call my mom", "I'm going call my mom", "Im going to cal my mom", "going call mom"];
for (const a of tries) {
  const g = gradeAnswer(a, T);
  console.log(g.result.padEnd(6), g.note ? "(nota)" : "      ", a);
}
console.log("--");
const pairs = [["gave upp", "gave up"], ["give in", "gave up"], ["neighbor", "neighbour"], ["dont worry", "Don't worry"], ["I dont know", "I don't know"], ["she gave in", "she gave up"]];
for (const [a, t] of pairs) console.log(gradeAnswer(a, t).result.padEnd(6), a, "→", t);
