	// Ready alerts: chat notice when a launcher, construction or move becomes ready,
	// plus an idle summary in the status panel.
	// Transitions are detected from state (future -> past timestamp), not from DOM countdowns.
	// Keys carry no timestamp: _diff rebasing shifts timestamps by a few ms on every server update.

	var readyPending = {};
	var moveCancelUntil = 0;
	var MOVE_CANCEL_WINDOW_MS = 3000;

	function collectTimers(country, buildList){
		var timers = [{ key: "move", kind: "move", city: "", ts: country.busy }];
		buildList.forEach(function(b){
			var city = country.cities[b.target];
			if(city && !city.bombed && b.ends > 0)
				timers.push({ key: "build:" + b.target, kind: "build", city: b.target, ts: b.ends });
		});
		for(var name in country.cities){
			var c = country.cities[name];
			if(!c.bombed && c.build && c.build.type == "nuclear")
				timers.push({ key: "nuke:" + name, kind: "nuke", city: name, ts: c.build.usable });
		}
		return latestPerKey(timers);
	}

	// builds[] is never pruned: a re-built city has several entries, only the latest counts.
	function latestPerKey(timers){
		var byKey = {};
		timers.forEach(function(t){
			if(!byKey[t.key] || byKey[t.key].ts < t.ts) byKey[t.key] = t;
		});
		return Object.keys(byKey).map(function(k){ return byKey[k]; });
	}

	function splitReady(timers, pending, now){
		var ready = timers.filter(function(t){ return t.ts <= now && pending[t.key] === true; });
		var nextPending = {};
		timers.forEach(function(t){
			if(t.ts > now) nextPending[t.key] = true;
		});
		return { ready: ready, pending: nextPending };
	}

	function citiesOfKind(ready, kind){
		return ready.filter(function(t){ return t.kind == kind; }).map(function(t){ return t.city; });
	}

	function readyNotices(ready){
		var notices = [];
		var built = citiesOfKind(ready, "build");
		var moveReady = citiesOfKind(ready, "move").length > 0;
		if(built.length > 0)
			notices.push("<b lang='en'>Construction finished</b>: " + built.join(", ") + (moveReady ? ". <b lang='en'>Your move is ready.</b>" : ""));
		else if(moveReady)
			notices.push("<b lang='en'>Your move is ready.</b>");
		citiesOfKind(ready, "nuke").forEach(function(city){
			notices.push("<b lang='en'>Nuclear missile ready</b>: " + city);
		});
		return notices;
	}

	function readyLaunchers(country, now){
		var names = [];
		for(var name in country.cities){
			var c = country.cities[name];
			if(!c.bombed && c.build && c.build.type == "nuclear" && c.build.usable <= now) names.push(name);
		}
		return names;
	}

	function idleSummaryHtml(country, now){
		var move = country.busy <= now ? "<b lang='en'>Move</b>" : "<s lang='en'>Move</s>";
		var launchers = readyLaunchers(country, now);
		var list = launchers.length > 0 ? launchers.join(", ") : "<span lang='en'>none</span>";
		return "<span lang='en'>Idle</span>: " + move + " | <span lang='en'>Ready launchers</span>: " + list;
	}

	function ReadyAlertsTick(){
		var country = Countries[your_county];
		if(!country) throw new Error("ReadyAlertsTick: no country for your_county=" + your_county);
		var result = splitReady(collectTimers(country, builds), readyPending, Date.now());
		readyPending = result.pending;
		readyNotices(dropCancelledMove(result.ready)).forEach(Notice);
		$("#idlestatus").html(idleSummaryHtml(country, Date.now()));
	}

	// Cancelling a move frees it at once; that is not a "move ready" event worth announcing.
	function muteMoveReady(){
		moveCancelUntil = Date.now() + MOVE_CANCEL_WINDOW_MS;
	}

	function dropCancelledMove(ready){
		if(Date.now() > moveCancelUntil || citiesOfKind(ready, "move").length == 0) return ready;
		moveCancelUntil = 0;
		return ready.filter(function(t){ return t.kind != "move"; });
	}

	function resetReadyAlerts(){
		moveCancelUntil = 0;
		readyPending = {};
	}
