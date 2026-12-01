# Gauge v6 veto probes (tools/score/v6/probes.js)

Root poker-zenith6. Each probe tampers a throwaway page of the served app (430x932 dsf3) and checks the veto function fires; the control column is the same check on the untouched page.

| probe | result | fires on tamper | fires on clean page | detail |
|---|---|---|---|---|
| network guard (fetch http://example.com + img example.org) | OK | true | false | ["http://example.com/x","https://example.org/p.png"] |
| green rule (green div on home) | OK | true | false | [{"label":"home phone","el":"#probeGreen","prop":"background","color":"rgb(46, 204, 64)","text":"tamper"}] |
| green rule exempt (.rec coach pick stays silent) | OK | true | false | [] |
| clipping (button off-screen right) | OK | true | false | ["#probeClip:cut-by-overflow-x","#probeClip2:cut-by-overflow-x","#probeSafe:inside-safe-area"] |
| clipping (button cut by overflow:hidden ancestor) | OK | true | false | "" |
| clipping (button inside 47px top safe-area, phone label) | OK | true | false | "" |
| clipping safe-area only applies to phone label | OK | true | false | "" |
| reward detection (stagnant learner: data-earned, reward, personal best; hidden ignored) | OK | true | false | [{"kind":"earned:leak-closed","text":"Leak closed"},{"kind":"reward","text":"Nice"},{"kind":"personal-best","text":"Personal best: 80%"}] |
| clipping scope: clipped button on NEW screen (data-today) is isNew=true (veto) | OK | true | false | ["#probeNewClip:true","#probeOldClip:false"] |
| clipping scope: clipped button on pre-existing screen is isNew=false (note only) | OK | true | false | "" |
| reward detection: text-only "Personal best" (no data-earned) flagged | OK | true | false | [{"kind":"text","text":"Personal best this week"}] |
| L-old fixture loads: 300 hands kept, no pageerror, 3 leaks incl river unfaced check | OK | true | false | {"hands":300,"errs":[]} |
| pageerror capture (injected uncaught exception) | OK | true | false | ["probe-uncaught"] |
