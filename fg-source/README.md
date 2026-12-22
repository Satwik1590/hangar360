# Source files for the simulator models

The files in `../fg/` were made from the FlightGear aircraft files in `Aircraft/` here, unchanged copies taken from
FlightGear's FGAddon collection at revision 21952 (https://sourceforge.net/p/flightgear/fgaddon/21952/tree/trunk/Aircraft/)
and, for the 36 aircraft added on 21 December 2026, revision 21993
(https://sourceforge.net/p/flightgear/fgaddon/21993/tree/trunk/Aircraft/).

They are licensed under the GNU General Public License, version 2 or 3 as listed in `../fg/CREDITS.html`
(the Bombardier CRJ900's AC3D model and textures, from `Aircraft/CRJ700-family`, are under CC BY 4.0 instead);
licence texts are in `../fg/`. Authors are listed in `../fg/CREDITS.html`. Each aircraft folder here also keeps that
aircraft's own licence, readme and author files (where it has any), its `-set.xml` (with the `-base.xml`, `-common.xml`
or similar files it includes for author and licence lines) and the model XML files that place the parts, all from the
same revision as its model. Aircraft whose folder has no licence file are covered by FGAddon's GPL v2 terms, as noted
in `../fg/CREDITS.html`.

`conv.py` is the script that converted them (Python 3 with numpy and Pillow):

    python conv.py            # converts every aircraft listed in fgparts.json
    python conv.py f22 b747   # or just some

It expects the FlightGear files in a folder named `fgraw/` next to it (rename `Aircraft/` to `fgraw/`) and writes to the
path in its `OUT` variable. `fgparts.json` lists which model files and offsets each aircraft uses; `fgcfg.json` holds
per-aircraft adjustments (parts left out, region names).

`gencredits.py` (run after `conv.py`, from this folder) writes `../fgmap.js`, `../fg/CREDITS.html` and the notice at the top of each converted file, using `fgauth.json` (authors and licences read from FGAddon, revision 21952; revision 21993 for the 36 aircraft added on 21 December 2026).

Options in `fgcfg.json` (per aircraft): `drop` (part names to leave out), `acdrop` (whole AC3D files to leave out), `only`,
`keep`, `gear` (extra names to tag as landing gear), `reg` (extra region names), `noprop` (do not spin parts named like
propellers: used for helicopter and tilt-rotor rotors, which turn about another axis), `propsplit` (one spinner per
propeller instead of one per file), `texdir` (extra folders to look for textures in), `decim` (merge vertices closer than
the given size in metres, to make very dense parts smaller), `maxtex` (largest texture side, default 2048),
`anim` (FlightGear rotate animations applied to the rest pose: object-name pattern, centre x, y, z in metres, axis x, y, z,
degrees; used to unfold the V-22's rotor blades the way the model's own XML does at its default setting), `scale` (x, y, z
factors, used for the Me 262 model, whose length and span were about 17% off) and `texsub` (use the aircraft's default
livery texture instead of the base texture, used for the A320neo's SAS livery).

The A380's tailplane and wing fairing are 3DS files (`Aircraft/A380/Models/htp.3ds`, `Aircraft/A380/Models/Wings/bathtub.3ds`).
Before running `conv.py a380`, turn them into AC3D files with

    python tds2ac.py fgraw/A380/Models/htp.3ds derived/htp.ac
    python tds2ac.py fgraw/A380/Models/Wings/bathtub.3ds derived/bathtub.ac

For those 36 aircraft the offsets at the root of a model XML file were applied to all the parts that file loads (as FlightGear does).

Changes from the originals: cockpit interiors, weapons, lights and effects were left out; parts were merged and
tagged by region; textures were resized and saved as WebP. For some of the aircraft added in December 2026, very dense
parts were simplified (`decim`), and ground equipment, alternative engines, floats and boarding ladders were left out.
Variant parts that the model XML hides by default (other noses, refuelling probes, hoists, stub wings, guns of another
version, boarding steps) were left out too. Two canopies live in sub-models that the first fetch skipped, so they were
added: `Aircraft/MiG-15/Models/Instruments/Canopy/` and `Aircraft/p51d/Models/Cockpit/canopy.ac` (with `enclosure.xml`).

## Pictures (`../thumbs/`)

Planes with a FlightGear model show a snapshot of that model, `../thumbs/<id>.webp` (720x440, transparent).
`make-thumbs.html` renders them: run `python thumbserver.py` (in this folder; it serves the site folder on
http://127.0.0.1:8766/, accepts `POST /save/<id>.webp` and writes the body, a `data:image/webp;base64,...` string,
into `../thumbs/`), open http://127.0.0.1:8766/fg-source/make-thumbs.html and wait until the tab title says `done`.
Add `?only=12,40` to redo some ids.
These pictures are snapshots of the GPL / CC BY models and are under the same licence and credits as each model, as
listed in `../fg/CREDITS.html`.

All other planes use this site's own side-view drawings, `../thumbs/<id>.svg`, made by `profiles.js` from the
figures in `../data.js` and the shape table in `../model.js`: run `node profiles.js` (or `node profiles.js 12 40`).
Planned aircraft are drawn as blueprints. It also writes `../thumbs/geo.js`, which the site no longer loads.
No FlightGear or Sketchfab artwork is used in the drawings.

After changing pictures, bump the `?v=` number in `pic()` in `../app.js` so browsers fetch the new files.
