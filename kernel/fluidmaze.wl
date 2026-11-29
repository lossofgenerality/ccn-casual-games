(* ---------- Fluid Maze, as games/fluidmaze/fluidmaze-rules.js: ticks; the box a grid of squares, side G, numbered p = y G + x from 0 ---------- *)
(* To be placed in ff_gameskernel.nb's release cell after Block Breaker 3D, with the line for "fluidmaze" in the table of games
   (see the end of this file), by the front end, as kernel/README.md and common/wolfram-cloud-build-process.md lay down.
   Uses xorshift32 (via ringBelow) and gamesSeedQ from the kernel. The two inner loops (a pass of the water, and its spreading on a
   level box) are compiled (to the Wolfram virtual machine, no C compiler needed): the same statements as the JavaScript, in loops with
   flags in place of break and continue. (c) Computational Classnotes · CC BY-NC-SA 4.0 *)
fluidSpan = 14; fluidDrainAt = 4; fluidDrainSize = 7; fluidLean = 25; fluidSteep = 70; fluidBreak = 70; fluidReach = 12;
fluidWall = -1; fluidDrain = -2; fluidEmpty = 0;
fluidParamsQ[p_Association] := With[{l = Lookup[p, "level", Null]}, IntegerQ[l] && 1 <= l <= 20];
fluidParamsQ[_] := False;
fluidSizeOf[level_Integer] := Min[9, 4 + Ceiling[level/3]];
fluidPoolOf[level_Integer] := 11 + Quotient[level, 2];
fluidLimitOf[level_Integer] := 30 (100 - 2 level);
fluidPull[t_Integer] := Which[t >= fluidLean, 1, t <= -fluidLean, -1, True, 0];

(* the maze by a depth-first walk from cell (0, 0), as Tilt Maze; then the corner room opened; walls, posts and the drain *)
fluidMakeGrid[level_Integer, seed_Integer] := Module[{n = fluidSizeOf[level], rng = <|"st" -> seed|>, S = fluidSpan, G, east, south, seen, stack, r, c, next, a, b, v, grid, onX, onY, w, d0},
  G = n S + 1;
  east = ConstantArray[True, {n, n}]; south = ConstantArray[True, {n, n}]; seen = ConstantArray[False, {n, n}];
  stack = {{0, 0}}; seen[[1, 1]] = True;
  While[stack =!= {},
   {r, c} = Last[stack];
   next = Select[{{r - 1, c}, {r, c + 1}, {r + 1, c}, {r, c - 1}}, #[[1]] >= 0 && #[[2]] >= 0 && #[[1]] < n && #[[2]] < n && ! seen[[#[[1]] + 1, #[[2]] + 1]] &];
   If[next === {}, stack = Most[stack]; Continue[]];
   {rng, v} = ringBelow[rng, Length[next]];
   {a, b} = next[[v + 1]];
   If[a == r, east[[r + 1, Min[b, c] + 1]] = False, south[[Min[a, r] + 1, c + 1]] = False];
   seen[[a + 1, b + 1]] = True; AppendTo[stack, {a, b}]];
  east[[1, 1]] = False; east[[2, 1]] = False; south[[1, 1]] = False; south[[1, 2]] = False;
  grid = ConstantArray[fluidEmpty, G G];
  Do[
   onX = Mod[x, S] == 0; onY = Mod[y, S] == 0;
   w = Which[
     x == 0 || y == 0 || x == G - 1 || y == G - 1, True,
     onX && onY, ! (x == S && y == S),
     onX, east[[Quotient[y, S] + 1, x/S]],
     onY, south[[y/S, Quotient[x, S] + 1]],
     True, False];
   If[w, grid[[y G + x + 1]] = fluidWall],
   {y, 0, G - 1}, {x, 0, G - 1}];
  d0 = (n - 1) S + fluidDrainAt;
  Do[grid[[y G + x + 1]] = fluidDrain, {y, d0, d0 + fluidDrainSize - 1}, {x, d0, d0 + fluidDrainSize - 1}];
  <|"n" -> n, "G" -> G, "grid" -> grid|>];

fluidStart[params_, seed_] := Module[{m, G, grid, id = 0, level},
  If[! fluidParamsQ[params] || ! gamesSeedQ[seed], Return[$Failed]];
  level = params["level"]; m = fluidMakeGrid[level, seed]; G = m["G"]; grid = m["grid"];
  Do[If[grid[[y G + x + 1]] == fluidEmpty, id++; grid[[y G + x + 1]] = id], {y, 1, fluidPoolOf[level]}, {x, 1, 2 fluidSpan - 1}];
  <|"level" -> level, "limit" -> fluidLimitOf[level], "n" -> m["n"], "G" -> G, "grid" -> grid, "water" -> id, "left" -> id, "drained" -> 0,
    "tick" -> 0, "tx" -> 0, "ty" -> 0, "moved" -> 0, "over" -> False|>];

(* One pass of the water (the JavaScript's pass, with lower and lonely written inline): drops furthest along the pull first (ties by
   square), each at most one square: straight, slantwise, sideways. Returns the grid followed by {drained, moved}. *)
fluidPassC = Compile[{{grid0, _Integer, 1}, {G, _Integer}, {tick, _Integer}, {gx, _Integer}, {gy, _Integer}, {sticky, _Integer}},
  Module[{grid = grid0, G2 = G G, dirs = {{1, 0}, {1, 1}, {0, 1}, {-1, 1}, {-1, 0}, {-1, -1}, {0, -1}, {1, -1}}, i = 0, buf, nd = 0, sorted,
    p = 0, x = 0, y = 0, order = {0, 0, 0, 0, 0}, o = 0, dx = 0, dy = 0, q = 0, v = 0, u = 0, g1 = 0, ok = True, done = False, j = 0,
    falls = False, levels = False, k = 0, w = 0, vv = 0, uu = 0, res = 0, side = 0, now = 0, then = 0, around = {0, 0, 0, 0, 0, 0, 0, 0},
    drained = 0, moved = 0},
   Do[If[dirs[[m, 1]] == gx && dirs[[m, 2]] == gy, i = m - 1], {m, 1, 8}];
   around = {1, -1, G, -G, G + 1, G - 1, -G + 1, -G - 1};
   buf = Table[0, {G2}];
   Do[If[grid[[pp + 1]] > 0, nd++; buf[[nd]] = -(Mod[pp, G] gx + Quotient[pp, G] gy) G2 + pp], {pp, 0, G2 - 1}];
   sorted = Sort[Take[buf, nd]];
   Do[
    p = Mod[sorted[[e]], G2]; x = Mod[p, G]; y = Quotient[p, G];
    order = If[Mod[tick + x + y, 2] == 1, {0, 1, -1, 2, -2}, {0, -1, 1, -2, 2}];
    done = False; j = 1;
    While[! done && j <= 5,
     o = order[[j]]; j++;
     dx = dirs[[Mod[i + o + 8, 8] + 1, 1]]; dy = dirs[[Mod[i + o + 8, 8] + 1, 2]]; q = p + dy G + dx; v = grid[[q + 1]];
     ok = ! (v == -1 || v > 0);
     If[ok && dx != 0 && dy != 0 && (grid[[p + dx + 1]] == -1 || grid[[p + dy G + 1]] == -1), ok = False];
     If[ok && (o == 2 || o == -2) && v == 0,
      g1 = gy G + gx; u = grid[[q + g1 + 1]];
      falls = u == 0 || u == -2;
      levels = False;
      If[! (grid[[p - g1 + 1]] > 0),
       (* lower: walking sideways along the surface from q, within REACH squares, a place with nothing under it *)
       side = dy G + dx; res = 0; k = 0;
       While[res == 0 && k < 12,
        w = q + k side; vv = grid[[w + 1]];
        If[vv == -2, res = 1,
         If[vv != 0, res = -1,
          uu = grid[[w + g1 + 1]];
          If[uu == 0 || uu == -2, res = 1, If[! (uu > 0), res = -1]]]];
        k++];
       levels = res == 1];
      If[! falls && ! levels, ok = False]];
     If[ok && sticky == 1 && o != 0 && v == 0,
      (* lonely: a drop with another beside it does not step aside onto a square with none beside it *)
      now = 0; then = 0;
      Do[If[grid[[p + around[[m]] + 1]] > 0, now++]; If[q + around[[m]] != p && grid[[q + around[[m]] + 1]] > 0, then++], {m, 1, 8}];
      If[now > 0 && then == 0, ok = False]];
     If[ok,
      If[v == -2, grid[[p + 1]] = 0; drained++, grid[[q + 1]] = grid[[p + 1]]; grid[[p + 1]] = 0];
      moved++; done = True]],
    {e, 1, nd}];
   Join[grid, {drained, moved}]],
  CompilationTarget -> "WVM", RuntimeOptions -> "Speed"];

(* Spreading on a level box, every other tick (the JavaScript's spread and around). Returns the grid followed by {drained, moved}. *)
fluidSpreadC = Compile[{{grid0, _Integer, 1}, {G, _Integer}, {tick, _Integer}},
  Module[{grid = grid0, G2 = G G, buf, nd = 0, ways = {1, G, -1, -G}, around = {0, 0, 0, 0, 0, 0, 0, 0}, p = 0, id = 0, here = 0, there = 0,
    t = 0, k = 0, q = 0, v = 0, done = False, drained = 0, moved = 0},
   around = {1, -1, G, -G, G + 1, G - 1, -G + 1, -G - 1};
   buf = Table[0, {G2}];
   Do[If[grid[[pp + 1]] > 0, nd++; buf[[nd]] = pp], {pp, 0, G2 - 1}];
   Do[
    p = buf[[e]]; id = grid[[p + 1]];
    here = 0; Do[If[grid[[p + around[[m]] + 1]] > 0, here++], {m, 1, 8}];
    If[here >= 3,
     t = Mod[Quotient[tick, 2] + Mod[p, G] + Quotient[p, G], 4];
     done = False; k = 0;
     While[! done && k < 4,
      q = p + ways[[Mod[t + k, 4] + 1]]; v = grid[[q + 1]]; k++;
      If[v == 0 || v == -2,
       there = 0; Do[If[q + around[[m]] != p && grid[[q + around[[m]] + 1]] > 0, there++], {m, 1, 8}];
       If[there >= 2 && there < here,
        grid[[p + 1]] = 0; If[v == -2, drained++, grid[[q + 1]] = id];
        moved++; done = True]]]],
    {e, 1, nd}];
   Join[grid, {drained, moved}]],
  CompilationTarget -> "WVM", RuntimeOptions -> "Speed"];

fluidApply[s0_Association, r_List] := Module[{s = s0, n = Length[r]},
  s["grid"] = Take[r, n - 2]; s["drained"] = s["drained"] + r[[n - 1]]; s["left"] = s["left"] - r[[n - 1]]; s["moved"] = s["moved"] + r[[n]]; s];

fluidStep[s0_Association, tilt_] := Module[{s = s0, m, gx, gy, passes, sticky},
  If[s["over"], Return[s]];
  s["tick"] = s["tick"] + 1; s["moved"] = 0;
  If[tilt =!= Null, s["tx"] = tilt[[1]]; s["ty"] = tilt[[2]]];
  m = Max[Abs[s["tx"]], Abs[s["ty"]]]; gx = fluidPull[s["tx"]]; gy = fluidPull[s["ty"]];
  passes = If[m >= fluidSteep, 2, 1]; sticky = If[m < fluidBreak, 1, 0];
  If[gx != 0 || gy != 0,
   Do[s = fluidApply[s, fluidPassC[s["grid"], s["G"], s["tick"], gx, gy, sticky]], {passes}],
   If[EvenQ[s["tick"]], s = fluidApply[s, fluidSpreadC[s["grid"], s["G"], s["tick"]]]]];
  Which[s["left"] == 0, s["over"] = True, s["tick"] >= s["limit"], s["over"] = True];
  s];

fluidEnoughQ[s_Association] := 10 s["drained"] >= 9 s["water"];
fluidScore[s_Association] := 10 s["drained"] + If[fluidEnoughQ[s], Quotient[s["limit"] - s["tick"], 3], 0];

fluidReplay[record_Association] := Module[{s, T, moves, k = 1, m, tilt, out, okT = IntegerQ[#] && -100 <= # <= 100 &},
  out = <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "", "drained" -> 0|>;
  s = fluidStart[Lookup[record, "params", Null], Lookup[record, "seed", Null]];
  If[s === $Failed, out["reason"] = "bad parameters"; Return[out]];
  out["optimal"] = s["water"];
  T = Lookup[record, "ticks", Null]; moves = Lookup[record, "moves", Null];
  If[! ListQ[moves] || ! IntegerQ[T] || T < 0 || T > s["limit"], out["reason"] = "no moves"; Return[out]];
  Do[
   If[s["over"], out["reason"] = "tick " <> ToString[t] <> " after the game ended"; Return[out, Module]];
   tilt = Null;
   If[k <= Length[moves],
    m = moves[[k]];
    If[! ListQ[m] || Length[m] != 3 || ! IntegerQ[m[[1]]] || m[[1]] < t || ! okT[m[[2]]] || ! okT[m[[3]]], out["reason"] = "illegal move at " <> ToString[k]; Return[out, Module]];
    If[m[[1]] == t, tilt = {m[[2]], m[[3]]}; k++]];
   s = fluidStep[s, tilt],
   {t, 1, T}];
  If[k <= Length[moves], out["reason"] = "illegal move at " <> ToString[k]; Return[out]];
  out["valid"] = True; out["moves"] = Length[moves]; out["solved"] = fluidEnoughQ[s]; out["score"] = fluidScore[s]; out["drained"] = s["drained"];
  out["reason"] = Which[s["left"] == 0, "all drained", fluidEnoughQ[s], "nine tenths drained", True, "stopped"];
  out];
fluidReplay[_] := <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "bad parameters", "drained" -> 0|>;
(* In the table of games, after "blockbreaker":
   "fluidmaze" -> <|"replay" -> fluidReplay, "paramsQ" -> fluidParamsQ, "same" -> (Lookup[#1, "level", Null] === Lookup[#2, "level", Null] &), "freshSeed" -> (gamesFreshSeed[] &)|> *)
