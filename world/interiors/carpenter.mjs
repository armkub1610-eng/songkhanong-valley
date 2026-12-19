export default {
 "id": "carpenter",
 "nameTh": "บ้านช่างไม้",
 "size": [
  12,
  8
 ],
 "ground": [
  {
   "type": "base",
   "rect": [
    0,
    0,
    12,
    8
   ],
   "tint": 13940116
  }
 ],
 "heights": [],
 "objects": [
  {
   "model": "props:wood",
   "pos": [
    -4.4,
    0,
    -2
   ],
   "rot": 0,
   "scale": 1,
   "options": {}
  },
  {
   "model": "props:axe",
   "pos": [
    4.4,
    0,
    -2
   ],
   "rot": 0,
   "scale": 1,
   "options": {}
  },
  {
   "model": "props:chest",
   "pos": [
    -2,
    0,
    -2
   ],
   "rot": 0,
   "scale": 1,
   "options": {}
  }
 ],
 "colliders": [
  {
   "index": 0,
   "rect": [
    -4.4,
    -2,
    2.1,
    2.12
   ]
  },
  {
   "index": 1,
   "rect": [
    4.4,
    -2,
    2.1,
    2.12
   ]
  },
  {
   "index": 2,
   "rect": [
    -2,
    -2,
    2.1,
    2.12
   ]
  }
 ],
 "walkable": [
  [
   0,
   0,
   12,
   8
  ]
 ],
 "water": [],
 "exits": [
  {
   "to": "z05-nipa-forest",
   "pos": [
    0,
    0,
    3
   ],
   "area": [
    0,
    3,
    2,
    1
   ],
   "spawn": [
    -15,
    0,
    -7
   ],
   "facing": 0
  }
 ],
 "doors": [],
 "docks": [],
 "spawnPoints": {
  "entry": [
   0,
   0,
   2
  ]
 },
 "interactables": [
  {
   "id": "wood",
   "index": 0,
   "pos": [
    -4.4,
    0,
    -0.43999999999999995
   ]
  },
  {
   "id": "axe",
   "index": 1,
   "pos": [
    4.4,
    0,
    -0.43999999999999995
   ]
  },
  {
   "id": "chest",
   "index": 2,
   "pos": [
    -2,
    0,
    -0.43999999999999995
   ]
  }
 ],
 "npcSpots": [
  {
   "id": "carpenterhost",
   "pos": [
    0,
    0,
    0
   ]
  }
 ],
 "waypoints": [
  {
   "pos": [
    0,
    0,
    2
   ],
   "next": [
    [
     0,
     0,
     1
    ],
    [
     0,
     0,
     3
    ]
   ]
  },
  {
   "pos": [
    0,
    0,
    0
   ],
   "next": [
    [
     0,
     0,
     1
    ]
   ]
  },
  {
   "pos": [
    0,
    0,
    1
   ],
   "next": [
    [
     0,
     0,
     0
    ],
    [
     0,
     0,
     2
    ]
   ]
  },
  {
   "pos": [
    0,
    0,
    3
   ],
   "next": [
    [
     0,
     0,
     2
    ]
   ]
  }
 ],
 "forage": [],
 "fishing": [],
 "tillable": [],
 "seasonal": {},
 "lighting": [],
 "level": 1,
 "upgrades": []
}
