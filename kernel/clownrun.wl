(* ---------- Clown Run, as games/clownrun/clownrun-rules.js: ticks; the glaze laid out flat, x round the ring (wrapping), y across ---------- *)
(* To be placed in ff_gameskernel.nb's release cell after Block Breaker 3D, with the line for "clownrun" in the table of games
   (see the end of this file), by the front end, as kernel/README.md and common/wolfram-cloud-build-process.md lay down.
   Uses xorshift32 (via ringBelow) and tiltDiv from the kernel. (c) Computational Classnotes · CC BY-NC-SA 4.0 *)
clownW = 180000; clownY = 16000; clownR = 900; clownS = 600; clownRun = 240; clownRunDiag = 170; clownLives = 3;
clownWake = 36; clownFuse = 40; clownBlast = 5000; clownDizzy = 75; clownSafe = 12000; clownNear = 45000;
clownLeap = 520; clownLeapTicks = 14; clownRound = 5400;
clownJumpTicks = 16; clownJumpWait = 45; clownJump = 9;  (* the jump (29 November 2026): 16 ticks in the air, then 45 before the next *)
clownDirs = {{0, 0}, {-1, 0}, {-1, 1}, {0, 1}, {1, 1}, {1, 0}, {1, -1}, {0, -1}, {-1, -1}};
clownParamsQ[p_Association] := With[{l = Lookup[p, "level", Null]}, IntegerQ[l] && 1 <= l <= 20];
clownParamsQ[_] := False;
clownWrap[d_Integer] := With[{m = Mod[d, clownW]}, If[m > clownW/2, m - clownW, m]];
clownD2[ax_, ay_, bx_, by_] := clownWrap[bx - ax]^2 + (by - ay)^2;
clownClampY[y_] := Max[-clownY, Min[clownY, y]];
clownCrawl[level_Integer, tick_Integer] := Min[200, 80 + 4 level + 4 Quotient[tick, 450]];
clownRest[level_Integer] := 50 - level;
clownHopperPercent[level_Integer] := Min[45, 3 + 2 level];
clownCap[level_Integer, tick_Integer] := Min[20, 4 + Quotient[level, 2] + Quotient[tick, 900]];
clownInterval[level_Integer, tick_Integer] := Max[25, 160 - 5 level - 8 Quotient[tick, 600]];
(* (x, y) moved toward (tx, ty) by at most sp, the short way round *)
clownToward[x_, y_, tx_, ty_, sp_] := Module[{dx = clownWrap[tx - x], dy = ty - y, d},
  d = Floor[Sqrt[dx^2 + dy^2]];
  If[d <= sp, {Mod[tx, clownW], ty}, {Mod[x + tiltDiv[dx sp, d], clownW], clownClampY[y + tiltDiv[dy sp, d]]}]];
clownStart[params_, seed_] := If[! clownParamsQ[params] || ! gamesSeedQ[seed], $Failed,
  <|"level" -> params["level"], "rng" -> <|"st" -> seed|>, "x" -> 0, "y" -> 0, "dir" -> 0, "tick" -> 0, "lives" -> clownLives, "dizzy" -> 0, "air" -> 0, "jumpWait" -> 0, "jumps" -> 0,
    "nextSpawn" -> 30, "nextId" -> 1, "sprinkles" -> {}, "points" -> 0, "crashes" -> 0, "blasted" -> 0, "over" -> False, "solved" -> False|>];
clownMovingQ[p_] := MemberQ[{"crawl", "rest", "leap"}, p["state"]];
clownStep[s0_Association, dir_] := Module[{s = s0, ux, uy, v, r, ahead, x, y, hopper, cs, sp = s0["sprinkles"], n, a, b, i, j, k, q, R2, C2},
  If[s["over"], Return[s]];
  s["tick"] = s["tick"] + 1;
  Which[dir === clownJump, If[s["air"] == 0 && s["jumpWait"] == 0, s["air"] = clownJumpTicks; s["jumps"] = s["jumps"] + 1],
   dir =!= Null, s["dir"] = dir];
  {ux, uy} = clownDirs[[s["dir"] + 1]]; v = If[ux != 0 && uy != 0, clownRunDiag, clownRun];
  s["x"] = Mod[s["x"] + ux v, clownW]; s["y"] = clownClampY[s["y"] + uy v];
  (* a sprinkle wakes, ahead of the clown or behind him, when there is room *)
  If[s["tick"] >= s["nextSpawn"],
   s["nextSpawn"] = s["tick"] + clownInterval[s["level"], s["tick"]];
   If[Length[sp] < clownCap[s["level"], s["tick"]],
    {s["rng"], r} = ringBelow[s["rng"], 2]; ahead = If[r == 0, -1, 1];
    {s["rng"], r} = ringBelow[s["rng"], clownNear - clownSafe + 1]; x = Mod[s["x"] + ahead (clownSafe + r), clownW];
    {s["rng"], r} = ringBelow[s["rng"], 2 (clownY - 1000) + 1]; y = r - (clownY - 1000);
    {s["rng"], r} = ringBelow[s["rng"], 100]; hopper = r < clownHopperPercent[s["level"]];
    AppendTo[sp, <|"id" -> s["nextId"], "kind" -> If[hopper, "hop", "crawl"], "state" -> "wake", "x" -> x, "y" -> y, "t" -> clownWake, "tx" -> 0, "ty" -> 0, "fuse" -> 0|>];
    s["nextId"] = s["nextId"] + 1]];
  (* the sprinkles move, in order *)
  cs = clownCrawl[s["level"], s["tick"]];
  Do[
   q = sp[[i]];
   Switch[q["state"],
    "wake", q["t"] = q["t"] - 1; If[q["t"] <= 0, q["state"] = If[q["kind"] === "hop", "rest", "crawl"]; q["t"] = clownRest[s["level"]]],
    "crawl", {q["x"], q["y"]} = clownToward[q["x"], q["y"], s["x"], s["y"], cs],
    "rest", q["t"] = q["t"] - 1; If[q["t"] <= 0, q["state"] = "leap"; q["t"] = clownLeapTicks; q["tx"] = s["x"]; q["ty"] = s["y"]],
    "leap", {q["x"], q["y"]} = clownToward[q["x"], q["y"], q["tx"], q["ty"], clownLeap]; q["t"] = q["t"] - 1;
     If[q["t"] <= 0 || (q["x"] == Mod[q["tx"], clownW] && q["y"] == q["ty"]), q["state"] = "rest"; q["t"] = clownRest[s["level"]]],
    "stuck", q["x"] = s["x"]; q["y"] = s["y"]];
   sp[[i]] = q,
   {i, Length[sp]}];
  (* two moving sprinkles that meet both pop *)
  R2 = (2 clownS)^2; n = Length[sp];
  Do[
   If[clownMovingQ[sp[[i]]],
    Do[
     If[clownMovingQ[sp[[j]]] && clownD2[sp[[i, "x"]], sp[[i, "y"]], sp[[j, "x"]], sp[[j, "y"]]] <= R2,
      sp[[i, "state"]] = "popped"; sp[[j, "state"]] = "popped"; s["crashes"] = s["crashes"] + 1; s["points"] = s["points"] + 100; Break[]],
     {j, i + 1, n}]],
   {i, n}];
  (* a moving sprinkle that touches the clown sticks, unless he is dizzy or in the air *)
  C2 = (clownR + clownS)^2;
  If[s["dizzy"] == 0 && s["air"] == 0,
   Do[If[clownMovingQ[sp[[i]]] && clownD2[sp[[i, "x"]], sp[[i, "y"]], s["x"], s["y"]] <= C2,
     sp[[i, "state"]] = "stuck"; sp[[i, "fuse"]] = clownFuse; sp[[i, "x"]] = s["x"]; sp[[i, "y"]] = s["y"]], {i, n}]];
  (* fuses burn; an explosion costs a life and pops every sprinkle round it *)
  Do[
   If[sp[[i, "state"]] === "stuck",
    sp[[i, "fuse"]] = sp[[i, "fuse"]] - 1;
    If[sp[[i, "fuse"]] <= 0,
     sp[[i, "state"]] = "popped"; s["lives"] = s["lives"] - 1; s["dizzy"] = clownDizzy; k = 0;
     Do[
      If[sp[[j, "state"]] =!= "popped" && clownD2[sp[[j, "x"]], sp[[j, "y"]], s["x"], s["y"]] <= clownBlast^2,
       If[sp[[j, "state"]] =!= "stuck", k++; s["points"] = s["points"] + 25];
       sp[[j, "state"]] = "popped"],
      {j, n}];
     s["blasted"] = s["blasted"] + k;
     If[s["lives"] <= 0, Break[]]]],
   {i, n}];
  s["sprinkles"] = Select[sp, #["state"] =!= "popped" &];
  If[s["dizzy"] > 0, s["dizzy"] = s["dizzy"] - 1];
  If[s["air"] > 0, s["air"] = s["air"] - 1; If[s["air"] == 0, s["jumpWait"] = clownJumpWait], If[s["jumpWait"] > 0, s["jumpWait"] = s["jumpWait"] - 1]];
  If[s["lives"] <= 0, s["over"] = True; Return[s]];
  If[Mod[s["tick"], 3] == 0, s["points"] = s["points"] + 1];
  If[s["tick"] >= clownRound, s["over"] = True; s["solved"] = True; s["points"] = s["points"] + 500 + 250 s["lives"]];
  s];
clownReplay[record_Association] := Module[{s, T, moves, k = 1, m, dir, out, okD = IntegerQ[#] && 0 <= # <= 9 &},
  out = <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> clownRound, "score" -> 0, "reason" -> "", "lives" -> 0, "popped" -> 0|>;
  s = clownStart[Lookup[record, "params", Null], Lookup[record, "seed", Null]];
  If[s === $Failed, out["reason"] = "bad parameters"; out["optimal"] = 0; Return[out]];
  T = Lookup[record, "ticks", Null]; moves = Lookup[record, "moves", Null];
  If[! ListQ[moves] || ! IntegerQ[T] || T < 0 || T > clownRound, out["reason"] = "no moves"; Return[out]];
  Do[
   If[s["over"], out["reason"] = "tick " <> ToString[t] <> " after the game ended"; Return[out, Module]];
   dir = Null;
   If[k <= Length[moves],
    m = moves[[k]];
    If[! ListQ[m] || Length[m] != 2 || ! IntegerQ[m[[1]]] || m[[1]] < t || ! okD[m[[2]]], out["reason"] = "illegal move at " <> ToString[k]; Return[out, Module]];
    If[m[[1]] == t, dir = m[[2]]; k++]];
   s = clownStep[s, dir],
   {t, 1, T}];
  If[k <= Length[moves], out["reason"] = "illegal move at " <> ToString[k]; Return[out]];
  out["valid"] = True; out["moves"] = Length[moves]; out["score"] = s["points"]; out["solved"] = s["solved"];
  out["lives"] = s["lives"]; out["popped"] = 2 s["crashes"] + s["blasted"];
  out["reason"] = Which[s["solved"], "survived", s["over"], "caught", True, "stopped"];
  out];
clownReplay[_] := <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "bad parameters", "lives" -> 0, "popped" -> 0|>;
(* In the table of games, after "blockbreaker":
   "clownrun" -> <|"replay" -> clownReplay, "paramsQ" -> clownParamsQ, "same" -> (Lookup[#1, "level", Null] === Lookup[#2, "level", Null] &), "freshSeed" -> (gamesFreshSeed[] &)|> *)
