(* ---------- Kirakira Hop, as games/kirakirahop/kirakirahop-rules.js: ticks; x across, rows of islands one after another ---------- *)
(* To be placed in ff_gameskernel.nb's release cell after Block Breaker 3D, with the line for "kirakirahop" in the table of games
   (see the end of this file), by the front end, as kernel/README.md and common/wolfram-cloud-build-process.md lay down.
   Uses xorshift32 (via ringBelow), tiltDiv and gamesSeedQ from the kernel. Rows and their islands are numbered from 0, as in the
   JavaScript; the lists here are read with + 1. (c) Computational Classnotes · CC BY-NC-SA 4.0 *)
hopBounce = 16; hopHop = 24; hopSide = 120; hopEdge = 3200; hopKiteReach = 700; hopKiteSweep = 2800; hopDizzy = 30; hopHearts = 3;
hopGrace = 150; hopMaxTicks = 30 600;
hopParamsQ[p_Association] := With[{l = Lookup[p, "level", Null]}, IntegerQ[l] && 1 <= l <= 20];
hopParamsQ[_] := False;
hopRowsOf[level_Integer] := 20 + 2 level;
hopWidthOf[level_Integer] := Max[700, 1500 - 30 level];
hopKiteChance[level_Integer] := Min[45, 10 + 2 level];
hopGloomPace[level_Integer] := Max[26, 50 - level];

(* the isles from the seed: rows of islands <|"cx", "w", "flower"|>, and each row's Yamikaze (<|"period", "phase"|>) or Null *)
hopMakeIsles[level_Integer, seed_Integer] := Module[{rng = <|"st" -> seed|>, n = hopRowsOf[level], rows, kites, main = 0, count, row, cx, w, fl, kite, v, period, phase},
  rows = {{<|"cx" -> 0, "w" -> 2400, "flower" -> False|>}}; kites = {Null};
  Do[
   {rng, v} = ringBelow[rng, 3]; count = 1 + v;
   {rng, v} = ringBelow[rng, 4401]; main = Max[-2600, Min[2600, main + v - 2200]];
   row = {};
   Do[
    If[i == 0, cx = main, {rng, v} = ringBelow[rng, 5201]; cx = v - 2600];
    {rng, v} = ringBelow[rng, 401]; w = hopWidthOf[level] + v;
    {rng, v} = ringBelow[rng, 10]; fl = v < 3;
    AppendTo[row, <|"cx" -> cx, "w" -> w, "flower" -> fl|>],
    {i, 0, count - 1}];
   AppendTo[rows, row];
   kite = Null;
   If[k >= 3,
    {rng, v} = ringBelow[rng, 100];
    If[v < hopKiteChance[level],
     {rng, v} = ringBelow[rng, 61]; period = 60 + v;
     {rng, v} = ringBelow[rng, 2 period]; phase = v;
     kite = <|"period" -> period, "phase" -> phase|>]];
   AppendTo[kites, kite],
   {k, 1, n}];
  AppendTo[rows, {<|"cx" -> 0, "w" -> 2 hopEdge, "flower" -> False|>}]; AppendTo[kites, Null];
  <|"n" -> n, "rows" -> rows, "kites" -> kites|>];

(* where row k's Yamikaze is across at tick t, or Null *)
hopKiteAt[isles_Association, k_Integer, t_Integer] := Module[{kt = isles["kites"][[k + 1]], P, u, A = hopKiteSweep},
  If[kt === Null, Return[Null]];
  P = kt["period"]; u = Mod[t + kt["phase"], 2 P];
  If[u < P, -A + Quotient[2 A u, P], A - Quotient[2 A (u - P), P]]];
hopGloomRow[level_Integer, t_Integer] := If[t < hopGrace, -2, -2 + Quotient[t - hopGrace, hopGloomPace[level]]];

hopStart[params_, seed_] := If[! hopParamsQ[params] || ! gamesSeedQ[seed], $Failed,
  <|"level" -> params["level"], "isles" -> hopMakeIsles[params["level"], seed], "tick" -> 0, "row" -> 0, "on" -> 0, "x" -> 0, "steer" -> 0, "go" -> 0,
    "from" -> 0, "to" -> 0, "t0" -> 0, "dur" -> hopBounce, "dizzy" -> 0, "hearts" -> hopHearts, "best" -> 0, "flowers" -> 0, "taken" -> {},
    "score" -> 0, "safe" -> False, "over" -> False, "why" -> ""|>];

hopTakeoff[s0_Association] := Module[{s = s0},
  s["from"] = s["row"]; s["t0"] = s["tick"];
  If[s["go"] == 1, s["to"] = s["row"] + 1; s["dur"] = hopHop, s["to"] = s["row"]; s["dur"] = hopBounce];
  s];
(* a fall or a catch: a heart, and back, dizzy, on the main island of the row it left *)
hopLose[s0_Association, what_String] := Module[{s = s0, p},
  s["hearts"] = s["hearts"] - 1;
  p = s["isles"]["rows"][[s["from"] + 1, 1]]; s["row"] = s["from"]; s["on"] = 0; s["x"] = p["cx"]; s["dizzy"] = hopDizzy;
  If[s["hearts"] == 0, s["over"] = True; s["why"] = If[what == "fall", "fell", "caught by a Yamikaze"]];
  s];

hopStep[s0_Association, input_] := Module[{s = s0, row, i, kx, key, n},
  If[s["over"], Return[s]];
  s["tick"] = s["tick"] + 1; n = s["isles"]["n"];
  If[input =!= Null, s["steer"] = input[[1]]; s["go"] = input[[2]]];
  If[s["dizzy"] > 0,
   s["dizzy"] = s["dizzy"] - 1; If[s["dizzy"] == 0, s = hopTakeoff[s]],
   s["x"] = Max[-hopEdge, Min[hopEdge, s["x"] + tiltDiv[s["steer"] hopSide, 100]]];
   If[s["tick"] - s["t0"] == s["dur"],
    row = s["isles"]["rows"][[s["to"] + 1]];
    i = FirstPosition[row, p_ /; 2 Abs[s["x"] - p["cx"]] <= p["w"], {0}, {1}, Heads -> False][[1]] - 1;
    kx = hopKiteAt[s["isles"], s["to"], s["tick"]];
    Which[
     i < 0, s = hopLose[s, "fall"],
     kx =!= Null && Abs[s["x"] - kx] < hopKiteReach, s = hopLose[s, "caught"],
     True,
     s["row"] = s["to"]; s["on"] = i;
     If[s["row"] > s["best"], s["best"] = s["row"]; If[s["row"] <= n, s["score"] = s["score"] + 100]];
     key = 4 s["row"] + i;
     If[row[[i + 1]]["flower"] && ! MemberQ[s["taken"], key], AppendTo[s["taken"], key]; s["flowers"] = s["flowers"] + 1; s["score"] = s["score"] + 50];
     If[s["row"] == n + 1,
      s["safe"] = True; s["over"] = True; s["why"] = "safe in Hidamari Meadow";
      s["score"] = s["score"] + 2000 + 500 s["hearts"] + Max[0, 2000 - Quotient[s["tick"], 3]],
      s = hopTakeoff[s]]]]];
  If[! s["over"] && s["row"] <= n && hopGloomRow[s["level"], s["tick"]] >= s["row"], s["over"] = True; s["why"] = "caught by the Gloom"];
  s];

hopReplay[record_Association] := Module[{s, T, moves, k = 1, m, input, out, okS = IntegerQ[#] && -100 <= # <= 100 &},
  out = <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "", "rows" -> 0, "flowers" -> 0|>;
  s = hopStart[Lookup[record, "params", Null], Lookup[record, "seed", Null]];
  If[s === $Failed, out["reason"] = "bad parameters"; Return[out]];
  out["optimal"] = s["isles"]["n"] + 1;
  T = Lookup[record, "ticks", Null]; moves = Lookup[record, "moves", Null];
  If[! ListQ[moves] || ! IntegerQ[T] || T < 0 || T > hopMaxTicks, out["reason"] = "no moves"; Return[out]];
  Do[
   If[s["over"], out["reason"] = "tick " <> ToString[t] <> " after the game ended"; Return[out, Module]];
   input = Null;
   If[k <= Length[moves],
    m = moves[[k]];
    If[! ListQ[m] || Length[m] != 3 || ! IntegerQ[m[[1]]] || m[[1]] < t || ! okS[m[[2]]] || ! MemberQ[{0, 1}, m[[3]]], out["reason"] = "illegal move at " <> ToString[k]; Return[out, Module]];
    If[m[[1]] == t, input = {m[[2]], m[[3]]}; k++]];
   s = hopStep[s, input],
   {t, 1, T}];
  If[k <= Length[moves], out["reason"] = "illegal move at " <> ToString[k]; Return[out]];
  out["valid"] = True; out["moves"] = Length[moves]; out["solved"] = s["safe"]; out["score"] = s["score"]; out["rows"] = s["best"]; out["flowers"] = s["flowers"];
  out["reason"] = If[s["over"], s["why"], "stopped"];
  out];
hopReplay[_] := <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "bad parameters", "rows" -> 0, "flowers" -> 0|>;
(* In the table of games, after "blockbreaker":
   "kirakirahop" -> <|"replay" -> hopReplay, "paramsQ" -> hopParamsQ, "same" -> (Lookup[#1, "level", Null] === Lookup[#2, "level", Null] &), "freshSeed" -> (gamesFreshSeed[] &)|> *)
