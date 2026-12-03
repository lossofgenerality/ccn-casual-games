(* ---------- Busy Lanes, as games/busylanes/busylanes-rules.js: ticks; places in thousandths of a cell; rows drawn from the seed in order ---------- *)
(* To be placed in ff_gameskernel.nb's release cell after Clown Run, with the line for "busylanes" in the table of games (see the end
   of this file), by the front end, as kernel/README.md and common/wolfram-cloud-build-process.md lay down.
   Uses xorshift32 (via ringBelow) and gamesSeedQ from the kernel. Rows are numbered from 0, as on the page; row r is s["rows"][[r + 1]].
   (c) Computational Classnotes · CC BY-NC-SA 4.0 *)
busyW = 4; busyCell = 1000; busyWrap = 18000; busyHalf = 300; busyEdge = busyW busyCell + 500; busySlow = 300; busyBack = 3;
busyAhead = 20; busyMaxTicks = 18000;
busyMoves = <|1 -> {0, 1}, 2 -> {1, 0}, 3 -> {0, -1}, 4 -> {-1, 0}|>;
busyParamsQ[p_Association] := Length[p] == 0;
busyParamsQ[_] := False;
busyPlaceAt[lane_Association, off_Integer, t_Integer] := Mod[off + lane["dir"] lane["speed"] t + busyWrap/2, busyWrap] - busyWrap/2;
busySnap[x_Integer] := Floor[(x + busyCell/2)/busyCell] busyCell;
(* one number from the game's generator, 0 to n - 1 *)
busyBelow[s_Association, n_Integer] := Module[{r = ringBelow[s["rng"], n], t = s}, t["rng"] = r[[1]]; {t, r[[2]]}];
(* row r, drawn in order; rows 0 and 1 are bare grass and draw nothing *)
busyMakeRow[s0_Association, r_Integer] := Module[{s = s0, d, k, v, lane, n, gap, len, off, trees = {}},
  If[r < 2, Return[{s, <|"kind" -> "grass", "trees" -> {}|>}]];
  d = Min[10, Quotient[r, 15]];
  {s, k} = busyBelow[s, 100];
  Which[
   k < 45,
   {s, v} = busyBelow[s, 2]; lane = <|"kind" -> "road", "dir" -> If[v == 1, 1, -1], "things" -> {}|>;
   {s, v} = busyBelow[s, 20]; lane["speed"] = 35 + 6 d + v;
   {s, v} = busyBelow[s, 2]; n = 2 + v + If[d >= 6, 1, 0]; gap = Quotient[busyWrap, n];
   Do[{s, v} = busyBelow[s, 2]; len = busyCell (1 + v); {s, off} = busyBelow[s, gap - len - 1500];
    AppendTo[lane["things"], <|"off" -> (i gap + off), "len" -> len|>], {i, 0, n - 1}];
   {s, lane},
   k < 70,
   {s, v} = busyBelow[s, 2]; lane = <|"kind" -> "river", "dir" -> If[v == 1, 1, -1], "things" -> {}|>;
   {s, v} = busyBelow[s, 15]; lane["speed"] = 25 + 4 d + v;
   n = If[d >= 7, 2, 3]; gap = Quotient[busyWrap, n];
   Do[{s, v} = busyBelow[s, 4]; len = 2000 + 500 v; {s, off} = busyBelow[s, gap - len];
    AppendTo[lane["things"], <|"off" -> (i gap + off), "len" -> len|>], {i, 0, n - 1}];
   {s, lane},
   True,
   Do[If[Length[trees] < 3, {s, v} = busyBelow[s, 100]; If[v < 16, AppendTo[trees, x]]], {x, -busyW, busyW}];
   {s, <|"kind" -> "grass", "trees" -> trees|>}]];
busyReady[s0_Association, upTo_Integer] := Module[{s = s0, row},
  While[Length[s["rows"]] <= upTo, {s, row} = busyMakeRow[s, Length[s["rows"]]]; AppendTo[s["rows"], row]]; s];
busyStart[params_, seed_] := If[! busyParamsQ[params] || ! gamesSeedQ[seed], $Failed,
  busyReady[<|"rng" -> <|"st" -> seed|>, "rows" -> {}, "tick" -> 0, "x" -> 0, "y" -> 0, "best" -> 0, "lastProgress" -> 0, "hops" -> 0,
    "over" -> False, "cause" -> ""|>, busyAhead]];
busyRow[s_Association, y_Integer] := s["rows"][[y + 1]];
busyOnLog[row_, x_, t_] := AnyTrue[row["things"], Abs[x - busyPlaceAt[row, #["off"], t]] 2 <= #["len"] &];
busyHit[row_, x_, t_] := AnyTrue[row["things"], Abs[x - busyPlaceAt[row, #["off"], t]] 2 < #["len"] + 2 busyHalf &];
busyStep[s0_Association, d_Integer] := Module[{s = s0, dx, dy, here, nx, ny, ok = True, there, row},
  If[s["over"], Return[s]];
  s["tick"] = s["tick"] + 1;
  If[d != 0,
   {dx, dy} = busyMoves[d]; here = busyRow[s, s["y"]]; nx = s["x"]; ny = s["y"] + dy;
   If[dx != 0,
    nx = If[here["kind"] === "river", s["x"], busySnap[s["x"]]] + dx busyCell; If[Abs[nx] > busyW busyCell, ok = False],
    If[ny < 0 || ny < s["best"] - busyBack, ok = False,
     s = busyReady[s, ny + busyAhead]; nx = If[busyRow[s, ny]["kind"] === "river", s["x"], busySnap[s["x"]]]; If[Abs[nx] > busyW busyCell, ok = False]]];
   If[ok, there = busyRow[s, ny]; If[there["kind"] === "grass" && MemberQ[there["trees"], nx/busyCell], ok = False]];
   If[ok, s["x"] = nx; s["y"] = ny; s["hops"] = s["hops"] + 1; If[s["y"] > s["best"], s["best"] = s["y"]; s["lastProgress"] = s["tick"]]]];
  s = busyReady[s, s["y"] + busyAhead];
  row = busyRow[s, s["y"]];
  Which[
   row["kind"] === "river",
   If[! busyOnLog[row, s["x"], s["tick"]], s["over"] = True; s["cause"] = "river",
    s["x"] = s["x"] + row["dir"] row["speed"]; If[Abs[s["x"]] > busyEdge, s["over"] = True; s["cause"] = "carried"]],
   row["kind"] === "road" && busyHit[row, s["x"], s["tick"]], s["over"] = True; s["cause"] = "car"];
  If[! s["over"] && s["tick"] - s["lastProgress"] > busySlow, s["over"] = True; s["cause"] = "slow"];
  If[! s["over"] && s["tick"] >= busyMaxTicks, s["over"] = True; s["cause"] = "time"];
  s];
busyReasons = <|"river" -> "fell in the river", "carried" -> "carried away", "car" -> "hit by a car", "slow" -> "too slow", "time" -> "the time is up"|>;
busyReplay[record_Association] := Module[{s, T, moves, k = 1, m, d, out, okD = IntegerQ[#] && 1 <= # <= 4 &},
  out = <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "", "best" -> 0, "hops" -> 0|>;
  s = busyStart[Lookup[record, "params", Null], Lookup[record, "seed", Null]];
  If[s === $Failed, out["reason"] = "bad parameters"; Return[out]];
  T = Lookup[record, "ticks", Null]; moves = Lookup[record, "moves", Null];
  If[! ListQ[moves] || ! IntegerQ[T] || T < 0 || T > busyMaxTicks, out["reason"] = "no moves"; Return[out]];
  Do[
   If[s["over"], out["reason"] = "tick " <> ToString[t] <> " after the game ended"; Return[out, Module]];
   d = 0;
   If[k <= Length[moves],
    m = moves[[k]];
    If[! ListQ[m] || Length[m] != 2 || ! IntegerQ[m[[1]]] || m[[1]] < t || ! okD[m[[2]]], out["reason"] = "illegal move at " <> ToString[k]; Return[out, Module]];
    If[m[[1]] == t, d = m[[2]]; k++]];
   s = busyStep[s, d],
   {t, 1, T}];
  If[k <= Length[moves], out["reason"] = "illegal move at " <> ToString[k]; Return[out]];
  out["valid"] = True; out["moves"] = Length[moves]; out["score"] = 10 s["best"]; out["best"] = s["best"]; out["hops"] = s["hops"];
  out["reason"] = If[s["over"], busyReasons[s["cause"]], "stopped"];
  out];
busyReplay[_] := <|"valid" -> False, "solved" -> False, "moves" -> 0, "optimal" -> 0, "score" -> 0, "reason" -> "bad parameters", "best" -> 0, "hops" -> 0|>;
(* In the table of games, after "clownrun":
   "busylanes" -> <|"replay" -> busyReplay, "paramsQ" -> busyParamsQ, "same" -> (True &), "freshSeed" -> (gamesFreshSeed[] &)|> *)
