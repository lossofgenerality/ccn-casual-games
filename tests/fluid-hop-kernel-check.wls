(* Tests kernel/fluidmaze.wl and kernel/kirakirahop.wl against the recorded games (tests/*-records.json): pure computation.
   Every cloud function is loaded first, then blocked, with the cloud base unreachable, and the block checked at the end.
   Run alone: wolframscript -file test-fluid-hop.wls > test-out.txt   (c) Computational Classnotes · CC BY-NC-SA 4.0 *)
dir = DirectoryName[$InputFileName];
Quiet[CloudObject["preload"]; CloudDeploy; CloudPut; CloudSave; DeleteObject; SetPermissions; CopyFile];
blocked = {CloudDeploy, CloudPut, CloudSave, CloudExport, CloudObject, DeleteObject, SetPermissions, DeleteFile, DeleteDirectory, CopyFile, RenameFile, URLRead, URLFetch, URLExecute};
Block[{CloudDeploy = (Throw["blocked CloudDeploy"] &), CloudPut = (Throw["blocked CloudPut"] &), CloudSave = (Throw["blocked CloudSave"] &),
   CloudExport = (Throw["blocked CloudExport"] &), CloudObject = (Throw["blocked CloudObject"] &), DeleteObject = (Throw["blocked DeleteObject"] &),
   SetPermissions = (Throw["blocked SetPermissions"] &), DeleteFile = (Throw["blocked DeleteFile"] &), DeleteDirectory = (Throw["blocked DeleteDirectory"] &),
   URLRead = (Throw["blocked URLRead"] &), URLFetch = (Throw["blocked URLFetch"] &), URLExecute = (Throw["blocked URLExecute"] &),
   $CloudBase = "https://cloud.invalid/"},
 Module[{res = <||>, check, t0},
  (* the kernel's helpers, exactly as in ff_gameskernel.nb *)
  xorshift32[x_Integer] := Module[{y = x}, y = BitXor[y, Mod[BitShiftLeft[y, 13], 2^32]]; y = BitXor[y, BitShiftRight[y, 17]]; y = BitXor[y, Mod[BitShiftLeft[y, 5], 2^32]]; y];
  gamesSeedQ[s_] := IntegerQ[s] && 1 <= s <= 2^32 - 1;
  ringBelow[s_Association, n_Integer] := Module[{t = s}, t["st"] = xorshift32[t["st"]]; {t, Mod[t["st"], n]}];
  tiltDiv[a_Integer, b_Integer] := If[a < 0, -Quotient[-a, b], Quotient[a, b]];
  gamesFreshSeed[] := 1;
  Get[FileNameJoin[{dir, "fluidmaze.wl"}]]; Get[FileNameJoin[{dir, "kirakirahop.wl"}]];
  check[file_, replay_] := Module[{j = Import[FileNameJoin[{dir, file}], "RawJSON"], bad = {}, times = {}},
    Do[Module[{got, tt},
       {tt, got} = AbsoluteTiming[replay[r["record"]]];
       AppendTo[times, {r["name"], Round[tt, 0.01]}];
       If[! AllTrue[Keys[r["expect"]], got[#] === r["expect"][#] &], AppendTo[bad, {r["name"], Select[Keys[r["expect"]], got[#] =!= r["expect"][#] &], KeyTake[got, Keys[r["expect"]]], r["expect"]}]]],
     {r, j["records"]}];
    <|"games" -> Length[j["records"]], "agree" -> Length[j["records"]] - Length[bad], "disagree" -> bad, "slowest" -> TakeLargestBy[times, Last, 3], "total seconds" -> Round[Total[times[[All, 2]]], 0.1]|>];
  res["fluidmaze"] = check["fluidmaze-records.json", fluidReplay];
  res["kirakirahop"] = check["kirakirahop-records.json", hopReplay];
  res["block held"] = Quiet[Catch[CloudPut[1, "x"]; "NOT HELD"]] === "blocked CloudPut" && $CloudBase === "https://cloud.invalid/";
  Print[ToString[res, InputForm]]]]
