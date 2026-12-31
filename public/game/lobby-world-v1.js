// Dealership forecourt for the free-drive lobby: a parking lot in front of the
// Torqen showroom and an exit road that leads west to the highway ramp.
// Car-forward is -z everywhere in the game; the lot's exit road runs along -x.
import {
    cn as Std, in as Mesh, yn as Plane, pt as Box, wt as Cyl, an as Basic,
    gt as CanvasTex, On as Repeat, kn as SRGB, Nt as Group
} from "./index-v6.js";

export const LOT = { minX: -31, maxX: 31, minZ: -21, maxZ: 21 };
export const ROAD = { minX: -260, maxX: -30, minZ: 3.5, maxZ: 12.5 };
export const ROAD_Z = 8;
export const HIGHWAY_X = -128;
export const CAR_SPOT = { x: 3, z: -10, heading: Math.PI / 2 };
export const SHOWROOM_Z = LOT.minZ - 2.4;
export const SPAWN = { x: 5.5, z: 4.5, yaw: 0.22 };

const hash = n => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };

function canvasTex(w, h, draw, repeat) {
    const c = document.createElement(`canvas`);
    c.width = w, c.height = h;
    draw(c.getContext(`2d`), w, h);
    const t = new CanvasTex(c);
    t.colorSpace = SRGB, t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = Repeat, t.repeat.set(repeat[0], repeat[1]);
    return t;
}

function asphaltTex(base, speck) {
    return canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = base, g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
            const v = hash(i * 3.1), s = 1 + hash(i * 7.7) * 2;
            g.fillStyle = v > .5 ? `rgba(255,255,255,${.03 + hash(i) * speck})` : `rgba(0,0,0,${.05 + hash(i * 1.7) * .16})`;
            g.fillRect(hash(i * 1.3) * w, hash(i * 2.9) * h, s, s);
        }
        for (let i = 0; i < 14; i++) {
            g.strokeStyle = `rgba(0,0,0,${.10 + hash(i * 5) * .12})`, g.lineWidth = 1 + hash(i * 9) * 1.5, g.beginPath();
            let x = hash(i * 11) * w, y = hash(i * 13) * h;
            g.moveTo(x, y);
            for (let k = 0; k < 6; k++) x += (hash(i * 17 + k) - .5) * 90, y += (hash(i * 19 + k) - .5) * 90, g.lineTo(x, y);
            g.stroke();
        }
    });
}

// Painted markings of the lot, drawn once into a transparent texture.
function markingsTex() {
    const S = 32; // px per metre
    const W = (LOT.maxX - LOT.minX) * S, H = (LOT.maxZ - LOT.minZ) * S;
    return canvasTex(W, H, g => {
        const px = x => (x - LOT.minX) * S, pz = z => (z - LOT.minZ) * S;
        g.clearRect(0, 0, W, H);
        g.strokeStyle = `rgba(244,244,238,.92)`, g.lineWidth = 5, g.lineCap = `butt`;
        const bayRow = (x0, x1, z0, z1) => {
            for (let x = x0; x <= x1 + .01; x += 3) g.beginPath(), g.moveTo(px(x), pz(z0)), g.lineTo(px(x), pz(z1)), g.stroke();
        };
        bayRow(-27, 27, 14.5, 20.2);          // south row
        bayRow(-27, -9, -20.2, -14.8);        // north-west row, beside the showroom doors
        bayRow(12, 27, -20.2, -14.8);         // north-east row
        // Display pad for the player's car.
        g.strokeStyle = `rgba(245,196,0,.95)`, g.lineWidth = 7;
        g.strokeRect(px(CAR_SPOT.x - 4.2), pz(CAR_SPOT.z - 2.3), 8.4 * S, 4.6 * S);
        g.setLineDash([26, 18]), g.lineWidth = 4;
        g.strokeRect(px(CAR_SPOT.x - 4.6), pz(CAR_SPOT.z - 2.7), 9.2 * S, 5.4 * S), g.setLineDash([]);
        // Lane arrows and lettering toward the west gate.
        g.fillStyle = `rgba(244,244,238,.92)`;
        const arrow = (x, z, rot) => {
            g.save(), g.translate(px(x), pz(z)), g.rotate(rot);
            g.beginPath(), g.moveTo(-70, -10), g.lineTo(10, -10), g.lineTo(10, -30), g.lineTo(70, 0), g.lineTo(10, 30), g.lineTo(10, 10), g.lineTo(-70, 10), g.closePath(), g.fill();
            g.restore();
        };
        arrow(-6, -4.5, Math.PI * .86), arrow(-14, 2.5, Math.PI * .8), arrow(-22, ROAD_Z, Math.PI), arrow(-27.5, ROAD_Z, Math.PI);
        g.save(), g.translate(px(-17), pz(ROAD_Z + 2.9)), g.rotate(Math.PI);
        g.font = `bold 54px sans-serif`, g.textAlign = `center`, g.fillText(`RODOVIA`, 0, 0), g.restore();
        // Zebra crossing in front of the showroom doors.
        for (let i = 0; i < 9; i++) g.fillRect(px(-5 + i * 1.1), pz(-20.5), .6 * S, 4.2 * S);
        // Stop line at the gate.
        g.fillRect(px(-30.6), pz(ROAD.minZ + .2), .45 * S, (ROAD.maxZ - ROAD.minZ - .4) * S);
    });
}

function signTex(text, sub, bg, fg, w = 1024, h = 256) {
    return canvasTex(w, h, g => {
        g.fillStyle = bg, g.fillRect(0, 0, w, h);
        g.fillStyle = fg, g.textAlign = `center`, g.textBaseline = `middle`;
        g.font = `900 ${sub ? h * .46 : h * .56}px "Arial Black", Arial, sans-serif`;
        g.fillText(text, w / 2, sub ? h * .4 : h * .52);
        if (sub) g.font = `600 ${h * .17}px Arial, sans-serif`, g.fillText(sub, w / 2, h * .8);
    });
}

export function buildWorld(low) {
    const group = new Group;
    group.name = `dealership-lobby`;
    const colliders = [];
    const solid = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });
    const add = (geo, mat, x, y, z, opts = {}) => {
        const m = new Mesh(geo, mat);
        m.position.set(x, y, z);
        if (opts.ry) m.rotation.y = opts.ry;
        if (opts.rx) m.rotation.x = opts.rx;
        if (opts.rz) m.rotation.z = opts.rz;
        m.castShadow = opts.cast !== false && !opts.flat, m.receiveShadow = opts.receive !== false;
        group.add(m);
        return m;
    };
    const flat = (w, d, mat, x, y, z, offset = 0) => {
        const m = add(new Plane(w, d), mat, x, y, z, { rx: -Math.PI / 2, flat: true });
        if (offset) mat.polygonOffset = true, mat.polygonOffsetFactor = -offset, mat.polygonOffsetUnits = -offset;
        return m;
    };

    // ---- ground ----
    const verge = new Std({ map: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = `#4d6b3f`, g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) g.fillStyle = hash(i) > .55 ? `rgba(120,150,84,.4)` : `rgba(44,66,38,.4)`, g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2 + hash(i * 7) * 3, 2 + hash(i * 9) * 3);
    }, [90, 60]), roughness: 1 });
    flat(900, 600, verge, -100, -.03, 0);
    const lotTex = asphaltTex(`#34373b`, .07);
    lotTex.wrapS = lotTex.wrapT = Repeat, lotTex.repeat.set(10, 7);
    const lotMat = new Std({ map: lotTex, roughness: .93, metalness: .02 });
    flat(LOT.maxX - LOT.minX + 3, LOT.maxZ - LOT.minZ + 5, lotMat, 0, 0, -1, 1);
    const roadTex = asphaltTex(`#2b2d30`, .05);
    roadTex.wrapS = roadTex.wrapT = Repeat, roadTex.repeat.set(40, 1.6);
    const roadMat = new Std({ map: roadTex, roughness: .9, metalness: .02 });
    const roadLen = ROAD.maxX - ROAD.minX;
    flat(roadLen, ROAD.maxZ - ROAD.minZ, roadMat, (ROAD.minX + ROAD.maxX) / 2, .004, ROAD_Z, 2);
    const marks = new Basic({ map: markingsTex(), transparent: true, depthWrite: false, toneMapped: false });
    flat(LOT.maxX - LOT.minX, LOT.maxZ - LOT.minZ, marks, 0, .012, 0, 4);
    const paint = new Basic({ color: 0xe9e9e2 }), amber = new Basic({ color: 0xf2b705 });
    paint.polygonOffset = amber.polygonOffset = true, paint.polygonOffsetFactor = amber.polygonOffsetFactor = -4, paint.polygonOffsetUnits = amber.polygonOffsetUnits = -4;
    for (let x = ROAD.maxX - 6; x > ROAD.minX; x -= 9) flat(3.6, .16, paint, x, .014, ROAD_Z);
    for (const z of [ROAD.minZ + .35, ROAD.maxZ - .35]) flat(roadLen, .14, amber, (ROAD.minX + ROAD.maxX) / 2, .014, z);

    // ---- kerbs and hedges around the lot ----
    const kerb = new Std({ color: 0xb9bcc0, roughness: .85 });
    const hedge = new Std({ color: 0x2f5a35, roughness: 1 });
    const edge = (x0, x1, z0, z1, withHedge = true) => {
        const w = Math.abs(x1 - x0) || .5, d = Math.abs(z1 - z0) || .5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        add(new Box(w, .16, d), kerb, cx, .08, cz, { cast: false });
        if (withHedge) add(new Box(Math.max(.9, w - .2), .9, Math.max(.9, d - .2)), hedge, cx + (w < 1 ? Math.sign(cx) * .7 : 0), .5, cz + (d < 1 ? Math.sign(cz) * .7 : 0));
    };
    edge(LOT.minX, LOT.maxX, LOT.maxZ + .25, LOT.maxZ + .25);                    // south
    edge(LOT.maxX + .25, LOT.maxX + .25, LOT.minZ, LOT.maxZ);                    // east
    edge(LOT.minX - .25, LOT.minX - .25, LOT.minZ, ROAD.minZ - .2);              // west, north of the gate
    edge(LOT.minX - .25, LOT.minX - .25, ROAD.maxZ + .2, LOT.maxZ);              // west, south of the gate
    for (const z of [ROAD.minZ - .3, ROAD.maxZ + .3]) add(new Box(roadLen, .16, .4), kerb, (ROAD.minX + ROAD.maxX) / 2, .08, z, { cast: false });

    // ---- showroom ----
    const BZ = LOT.minZ - 2.4, depth = 20, width = 52, height = 8.2;
    const shell = new Std({ color: 0x17191d, roughness: .45, metalness: .55 });
    const white = new Std({ color: 0xf2f3f5, roughness: .35, metalness: .05 });
    const glass = new Std({ color: 0x9fc4d8, roughness: .04, metalness: .9, transparent: true, opacity: .26, envMapIntensity: 1.6, depthWrite: false });
    const floor = new Std({ color: 0xe9ecef, roughness: .12, metalness: .25 });
    const glow = new Basic({ color: 0xfff4de, toneMapped: false });
    flat(width - 1, depth - 1, floor, 0, .05, BZ - depth / 2, 3);
    add(new Box(width, .5, depth), shell, 0, height, BZ - depth / 2);                               // roof
    add(new Box(width + 2.4, .32, 5.2), white, 0, height - 1.0, BZ + 2.2);                         // canopy
    add(new Box(width, height, .5), shell, 0, height / 2, BZ - depth);                             // back wall
    for (const s of [-1, 1]) add(new Box(.5, height, depth), shell, s * width / 2, height / 2, BZ - depth / 2);
    add(new Box(width, 1.9, .55), shell, 0, height - .95, BZ);                                      // fascia above the glass
    for (let i = -4; i <= 4; i++) add(new Box(.22, height - 1.9, .3), shell, i * (width / 8), (height - 1.9) / 2, BZ); // mullions
    for (let i = -4; i < 4; i++) {
        if (i === -1 || i === 0) continue; // open doorway in the middle
        add(new Plane(width / 8 - .22, height - 1.9), glass, (i + .5) * (width / 8), (height - 1.9) / 2, BZ, { cast: false, receive: false });
    }
    for (let i = -3; i <= 3; i++) add(new Box(5.2, .08, .5), glow, i * 7, height - .32, BZ - 5 - (Math.abs(i) % 2) * 6, { cast: false, receive: false });
    add(new Box(width - 1, 3.2, .1), new Std({ color: 0xc8102e, roughness: .5 }), 0, 4.2, BZ - depth + .32, { cast: false });
    const logo = new Basic({ map: signTex(`TORQEN`, `S U P E R C A R S`, `#c8102e`, `#ffffff`, 1024, 320), toneMapped: false });
    add(new Plane(12, 3.75), logo, 0, 4.2, BZ - depth + .4, { cast: false, receive: false });
    const sign = new Basic({ map: signTex(`TORQEN MOTORS`, null, `#0c0d10`, `#ffffff`, 1536, 256), toneMapped: false });
    add(new Plane(19.5, 3.25 * .52), sign, 0, height - .95, BZ + .3, { cast: false, receive: false });
    const desk = new Std({ color: 0x1b1d21, roughness: .3, metalness: .6 });
    add(new Box(5, 1.1, 1.2), desk, -15, .6, BZ - 14);
    add(new Box(5.1, .06, 1.3), white, -15, 1.17, BZ - 14);
    for (const x of [-9, 9]) { // turntables for the showroom cars
        add(new Cyl(3.4, 3.4, .14, 48), desk, x, .12, BZ - 8.5);
        add(new Cyl(3.15, 3.15, .02, 48), new Std({ color: 0xd9dde2, roughness: .08, metalness: .7 }), x, .2, BZ - 8.5, { cast: false });
    }
    solid(-width / 2, width / 2, BZ - depth - 1, BZ - depth + .6);
    solid(-width / 2 - .5, -width / 2 + .6, BZ - depth, BZ + .4), solid(width / 2 - .6, width / 2 + .5, BZ - depth, BZ + .4);
    solid(-width / 2, -width / 8, BZ - .4, BZ + .4), solid(width / 8, width / 2, BZ - .4, BZ + .4), solid(-.2, .2, BZ - .3, BZ + .3);
    solid(-18, -12, BZ - 15, BZ - 13);

    // ---- lamp posts ----
    const steel = new Std({ color: 0x2a2d31, roughness: .5, metalness: .7 });
    const lamp = new Basic({ color: 0xfff1cf, toneMapped: false });
    const post = (x, z, ry) => {
        add(new Cyl(.09, .13, 7, 10), steel, x, 3.5, z);
        add(new Box(1.7, .1, .16), steel, x + Math.sin(ry) * .8, 6.95, z + Math.cos(ry) * .8, { ry: ry - Math.PI / 2 });
        add(new Box(.7, .08, .3), lamp, x + Math.sin(ry) * 1.5, 6.86, z + Math.cos(ry) * 1.5, { ry: ry - Math.PI / 2, cast: false, receive: false });
        add(new Cyl(.32, .36, .34, 12), kerb, x, .17, z);
        solid(x - .34, x + .34, z - .34, z + .34);
    };
    for (const x of [-24, -8, 8, 24]) post(x, 11.6, Math.PI), post(x, -12.8, 0);
    for (let x = -52; x > -240; x -= 34) post(x, ROAD.maxZ + 1.3, Math.PI), post(x - 17, ROAD.minZ - 1.3, 0);

    // ---- bollards beside the display pad, flags, planters ----
    const bollard = new Std({ color: 0xd8dbe0, roughness: .25, metalness: .9 });
    for (const [x, z] of [[CAR_SPOT.x - 5.4, CAR_SPOT.z - 3.4], [CAR_SPOT.x + 5.4, CAR_SPOT.z - 3.4], [CAR_SPOT.x + 5.4, CAR_SPOT.z + 3.4]]) {
        add(new Cyl(.07, .07, .9, 12), bollard, x, .45, z), solid(x - .12, x + .12, z - .12, z + .12);
    }
    const flagColors = [0xc8102e, 0x111317, 0xf2f3f5];
    for (let i = 0; i < 3; i++) {
        const x = 20 + i * 3.4, z = LOT.minZ - .6;
        add(new Cyl(.05, .07, 9, 8), bollard, x, 4.5, z);
        add(new Box(1.5, 2.6, .03), new Std({ color: flagColors[i], roughness: .8, side: 2 }), x + .82, 7.5, z, { cast: false });
        solid(x - .12, x + .12, z - .12, z + .12);
    }
    const pot = new Std({ color: 0x3a3d42, roughness: .7 });
    for (const x of [-7.6, 1.1]) {
        add(new Box(1.1, .7, 1.1), pot, x, .35, BZ + 1.5), add(new Box(.9, 1.1, .9), hedge, x, 1.2, BZ + 1.5);
        solid(x - .6, x + .6, BZ + .9, BZ + 2.1);
    }

    // ---- exit gate and highway signs ----
    const gateHouse = add(new Box(2.2, 2.6, 2.2), white, LOT.minX - 2.2, 1.3, ROAD.minZ - 1.9);
    add(new Box(2.6, .14, 2.6), shell, LOT.minX - 2.2, 2.68, ROAD.minZ - 1.9);
    solid(gateHouse.position.x - 1.2, gateHouse.position.x + 1.2, ROAD.minZ - 3.1, ROAD.minZ - .7);
    add(new Box(.3, 1.1, .3), steel, LOT.minX - 2, .55, ROAD.minZ - .45);
    const arm = new Group;
    arm.position.set(LOT.minX - 2, 1.05, ROAD.minZ - .45);
    const armMat = new Std({ map: canvasTex(256, 16, (g, w, h) => {
        for (let i = 0; i < 8; i++) g.fillStyle = i % 2 ? `#ffffff` : `#d21f2b`, g.fillRect(i * w / 8, 0, w / 8, h);
    }), roughness: .5 });
    const bar = new Mesh(new Box(.12, .12, ROAD.maxZ - ROAD.minZ), armMat);
    bar.position.z = (ROAD.maxZ - ROAD.minZ) / 2, bar.castShadow = true, arm.add(bar), group.add(arm);

    const green = signTex(`RODOVIA`, `SIGA EM FRENTE  ·  HIGHWAY`, `#0d6b3a`, `#ffffff`, 1024, 320);
    const gantry = x => {
        for (const z of [ROAD.minZ - 1.1, ROAD.maxZ + 1.1]) add(new Cyl(.16, .2, 6.6, 10), steel, x, 3.3, z), solid(x - .3, x + .3, z - .3, z + .3);
        add(new Box(.3, .3, ROAD.maxZ - ROAD.minZ + 2.6), steel, x, 6.5, ROAD_Z);
        add(new Box(.12, 2.5, 7.6), new Std({ color: 0x0d6b3a, roughness: .6 }), x, 5.2, ROAD_Z);
        add(new Plane(7.4, 2.3), new Basic({ map: green, toneMapped: false }), x + .08, 5.2, ROAD_Z, { ry: Math.PI / 2, cast: false, receive: false });
    };
    gantry(-58), gantry(HIGHWAY_X + 12);
    const rail = new Std({ color: 0xb4b8be, roughness: .35, metalness: .85 });
    for (const z of [ROAD.minZ - .75, ROAD.maxZ + .75]) {
        add(new Box(roadLen - 12, .3, .06), rail, (ROAD.minX + ROAD.maxX) / 2 - 6, .62, z);
        for (let x = ROAD.maxX - 14; x > ROAD.minX; x -= 4) add(new Box(.1, .7, .1), steel, x, .35, z, { cast: false });
    }

    // ---- conifers along the verge ----
    const trunk = new Std({ color: 0x4a3626, roughness: 1 }), leaf = new Std({ color: 0x24492c, roughness: 1 });
    const tree = (x, z, s) => {
        add(new Cyl(.14 * s, .2 * s, 1.4 * s, 7), trunk, x, .7 * s, z);
        for (let i = 0; i < 3; i++) {
            add(new Cyl(.05, (1.7 - i * .42) * s, 1.7 * s, 9), leaf, x, (1.9 + i * 1.15) * s, z);
        }
        solid(x - .3, x + .3, z - .3, z + .3);
    };
    const trees = low ? 16 : 38;
    for (let i = 0; i < trees; i++) {
        const along = i % 2 === 0;
        if (along) tree(-40 - hash(i * 3) * 200, i % 4 ? ROAD.maxZ + 4 + hash(i) * 14 : ROAD.minZ - 4 - hash(i) * 14, .9 + hash(i * 7) * .7);
        else tree(-34 + hash(i * 5) * 70, LOT.maxZ + 3.5 + hash(i * 2) * 12, .9 + hash(i * 9) * .7);
    }
    for (let i = 0; i < 6; i++) tree(LOT.maxX + 3.5 + hash(i * 4) * 8, -18 + i * 7, 1 + hash(i) * .6);


    let lift = 0;
    return {
        group, colliders, arm,
        // The barrier lifts as the car nears the gate.
        update(dt, carX, carZ, driving) {
            const near = driving && carX < LOT.minX + 16 && carZ > ROAD.minZ - 4 && carZ < ROAD.maxZ + 4;
            lift += ((near ? 1 : 0) - lift) * (1 - Math.exp(-3.5 * dt));
            arm.rotation.x = -lift * 1.45;
            return lift;
        },
        dispose() {
            group.traverse(o => {
                if (!o.isMesh) return;
                o.geometry.dispose();
                o.material.map?.dispose(), o.material.dispose();
            });
            group.removeFromParent();
        }
    };
}
