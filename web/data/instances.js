// Precomputed instances & verified Truck+Drone (VRPMV) benchmarks
window.VRPMV_DATA = {
  "P-n10-k2": {
    "name": "P-n10-k2",
    "tier": "small",
    "label": "P-n10-k2 (10 Customers \u2022 Validation)",
    "subtitle": "Small exact-scale validation \u2014 watch GA converge to the optimal Truck+Drone route.",
    "vehicle_capacity": 50.0,
    "max_vehicle_number": 1,
    "light_vehicle_capacity": 20,
    "light_vehicle_range": 25,
    "default_pop": 80,
    "default_gen": 60,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 1.0,
          "y": 4.0
        },
        "demand": 2.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 2.9
      },
      "customer_10": {
        "coordinates": {
          "x": 4.0,
          "y": 6.0
        },
        "demand": 8.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 1.8
      },
      "customer_2": {
        "coordinates": {
          "x": 6.0,
          "y": 4.0
        },
        "demand": 1.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 3.5
      },
      "customer_3": {
        "coordinates": {
          "x": 3.0,
          "y": 7.0
        },
        "demand": 6.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 2.6
      },
      "customer_4": {
        "coordinates": {
          "x": 5.0,
          "y": 7.0
        },
        "demand": 3.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 4.7
      },
      "customer_5": {
        "coordinates": {
          "x": 11.0,
          "y": 1.0
        },
        "demand": 2.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 1.1
      },
      "customer_6": {
        "coordinates": {
          "x": 0.0,
          "y": 5.0
        },
        "demand": 9.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_7": {
        "coordinates": {
          "x": 9.0,
          "y": 6.0
        },
        "demand": 8.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 3.8
      },
      "customer_8": {
        "coordinates": {
          "x": 2.0,
          "y": 1.0
        },
        "demand": 4.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 4.2
      },
      "customer_9": {
        "coordinates": {
          "x": 14.0,
          "y": 0.0
        },
        "demand": 3.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 4.2
      },
      "deport": {
        "coordinates": {
          "x": 0.0,
          "y": 0.0
        },
        "demand": 0.0,
        "due_time": 1200.0,
        "ready_time": 0.0,
        "service_time": 0.0
      }
    },
    "benchmark": {
      "name": "Optimal Truck + Drone Benchmark (VRPMV)",
      "cost": 24.3,
      "truck_only_cost": 40.95,
      "routes": [
        {
          "vehicle_id": 1,
          "heavy": [
            1,
            10,
            8
          ],
          "light": [
            {
              "depart": 1,
              "rejoin": 10,
              "customers": [
                6,
                3,
                4,
                2
              ]
            },
            {
              "depart": 10,
              "rejoin": 8,
              "customers": [
                7,
                9,
                5
              ]
            }
          ]
        }
      ]
    }
  },
  "P-n15-0": {
    "name": "P-n15-0",
    "tier": "small",
    "label": "P-n15-0 (15 Customers \u2022 Validation)",
    "subtitle": "Multi-truck small benchmark \u2014 verify GA accuracy across 2 trucks + synchronized drones.",
    "vehicle_capacity": 30.0,
    "max_vehicle_number": 2,
    "light_vehicle_capacity": 15,
    "light_vehicle_range": 180,
    "default_pop": 100,
    "default_gen": 80,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 52.0,
          "y": 97.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_10": {
        "coordinates": {
          "x": 9.0,
          "y": 82.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_11": {
        "coordinates": {
          "x": 74.0,
          "y": 55.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_12": {
        "coordinates": {
          "x": 96.0,
          "y": 93.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_13": {
        "coordinates": {
          "x": 6.0,
          "y": 81.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_14": {
        "coordinates": {
          "x": 10.0,
          "y": 77.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_15": {
        "coordinates": {
          "x": 56.0,
          "y": 94.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_2": {
        "coordinates": {
          "x": 100.0,
          "y": 96.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_3": {
        "coordinates": {
          "x": 94.0,
          "y": 85.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_4": {
        "coordinates": {
          "x": 4.0,
          "y": 44.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_5": {
        "coordinates": {
          "x": 77.0,
          "y": 53.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_6": {
        "coordinates": {
          "x": 57.0,
          "y": 75.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_7": {
        "coordinates": {
          "x": 77.0,
          "y": 48.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_8": {
        "coordinates": {
          "x": 34.0,
          "y": 62.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_9": {
        "coordinates": {
          "x": 60.0,
          "y": 38.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "deport": {
        "coordinates": {
          "x": 0.0,
          "y": 0.0
        },
        "demand": 0.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      }
    },
    "benchmark": {
      "name": "Optimal Truck + Drone Benchmark (VRPMV)",
      "cost": 397.07,
      "truck_only_cost": 538.86,
      "routes": [
        {
          "vehicle_id": 1,
          "heavy": [
            9,
            7,
            5,
            11
          ],
          "light": [
            {
              "depart": 5,
              "rejoin": 11,
              "customers": [
                3,
                2,
                12
              ]
            }
          ]
        },
        {
          "vehicle_id": 2,
          "heavy": [
            4,
            8
          ],
          "light": [
            {
              "depart": 4,
              "rejoin": 8,
              "customers": [
                14,
                13,
                10,
                1,
                15,
                6
              ]
            }
          ]
        }
      ]
    }
  },
  "P-n20-0": {
    "name": "P-n20-0",
    "tier": "small",
    "label": "P-n20-0 (20 Customers \u2022 Validation)",
    "subtitle": "Upper boundary of exact MIP tractability \u2014 3 trucks + drones validated against optimal target.",
    "vehicle_capacity": 30.0,
    "max_vehicle_number": 2,
    "light_vehicle_capacity": 15,
    "light_vehicle_range": 180,
    "default_pop": 120,
    "default_gen": 100,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 26.0,
          "y": 93.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_10": {
        "coordinates": {
          "x": 77.0,
          "y": 53.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_11": {
        "coordinates": {
          "x": 32.0,
          "y": 71.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_12": {
        "coordinates": {
          "x": 83.0,
          "y": 21.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_13": {
        "coordinates": {
          "x": 60.0,
          "y": 89.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_14": {
        "coordinates": {
          "x": 30.0,
          "y": 69.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_15": {
        "coordinates": {
          "x": 19.0,
          "y": 99.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_16": {
        "coordinates": {
          "x": 95.0,
          "y": 92.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_17": {
        "coordinates": {
          "x": 51.0,
          "y": 71.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_18": {
        "coordinates": {
          "x": 8.0,
          "y": 72.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_19": {
        "coordinates": {
          "x": 2.0,
          "y": 99.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_2": {
        "coordinates": {
          "x": 47.0,
          "y": 86.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_20": {
        "coordinates": {
          "x": 87.0,
          "y": 34.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_3": {
        "coordinates": {
          "x": 24.0,
          "y": 24.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_4": {
        "coordinates": {
          "x": 67.0,
          "y": 1.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_5": {
        "coordinates": {
          "x": 19.0,
          "y": 10.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_6": {
        "coordinates": {
          "x": 82.0,
          "y": 14.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_7": {
        "coordinates": {
          "x": 40.0,
          "y": 85.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_8": {
        "coordinates": {
          "x": 83.0,
          "y": 37.0
        },
        "demand": 5.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_9": {
        "coordinates": {
          "x": 48.0,
          "y": 100.0
        },
        "demand": 2.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "deport": {
        "coordinates": {
          "x": 0.0,
          "y": 0.0
        },
        "demand": 0.0,
        "due_time": 1000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      }
    },
    "benchmark": {
      "name": "Optimal Truck + Drone Benchmark (VRPMV)",
      "cost": 485.34,
      "truck_only_cost": 663.83,
      "routes": [
        {
          "vehicle_id": 1,
          "heavy": [
            3,
            6,
            4
          ],
          "light": [
            {
              "depart": 3,
              "rejoin": 6,
              "customers": [
                7,
                17,
                10,
                8,
                20,
                12
              ]
            }
          ]
        },
        {
          "vehicle_id": 2,
          "heavy": [
            14,
            11,
            18
          ],
          "light": [
            {
              "depart": 14,
              "rejoin": 11,
              "customers": [
                9,
                16,
                13,
                2
              ]
            },
            {
              "depart": 11,
              "rejoin": 18,
              "customers": [
                1,
                15,
                19
              ]
            }
          ]
        },
        {
          "vehicle_id": 3,
          "heavy": [
            5
          ],
          "light": []
        }
      ]
    }
  },
  "A-n32-k5": {
    "name": "A-n32-k5",
    "tier": "large",
    "label": "A-n32-k5 (31 Customers \u2022 5-Truck Fleet)",
    "subtitle": "Augerat 31-customer fleet \u2014 GA coordinates 5 trucks + aerial drone sorties live.",
    "vehicle_capacity": 100.0,
    "max_vehicle_number": 5,
    "light_vehicle_capacity": 45,
    "light_vehicle_range": 150,
    "default_pop": 100,
    "default_gen": 100,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 96.0,
          "y": 44.0
        },
        "demand": 19.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_10": {
        "coordinates": {
          "x": 3.0,
          "y": 82.0
        },
        "demand": 8.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_11": {
        "coordinates": {
          "x": 5.0,
          "y": 10.0
        },
        "demand": 14.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_12": {
        "coordinates": {
          "x": 98.0,
          "y": 52.0
        },
        "demand": 21.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_13": {
        "coordinates": {
          "x": 84.0,
          "y": 25.0
        },
        "demand": 16.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_14": {
        "coordinates": {
          "x": 61.0,
          "y": 59.0
        },
        "demand": 3.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_15": {
        "coordinates": {
          "x": 1.0,
          "y": 65.0
        },
        "demand": 22.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_16": {
        "coordinates": {
          "x": 88.0,
          "y": 51.0
        },
        "demand": 18.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_17": {
        "coordinates": {
          "x": 91.0,
          "y": 2.0
        },
        "demand": 19.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_18": {
        "coordinates": {
          "x": 19.0,
          "y": 32.0
        },
        "demand": 1.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_19": {
        "coordinates": {
          "x": 93.0,
          "y": 3.0
        },
        "demand": 24.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_2": {
        "coordinates": {
          "x": 50.0,
          "y": 5.0
        },
        "demand": 21.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_20": {
        "coordinates": {
          "x": 50.0,
          "y": 93.0
        },
        "demand": 8.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_21": {
        "coordinates": {
          "x": 98.0,
          "y": 14.0
        },
        "demand": 12.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_22": {
        "coordinates": {
          "x": 5.0,
          "y": 42.0
        },
        "demand": 4.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_23": {
        "coordinates": {
          "x": 42.0,
          "y": 9.0
        },
        "demand": 8.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_24": {
        "coordinates": {
          "x": 61.0,
          "y": 62.0
        },
        "demand": 24.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_25": {
        "coordinates": {
          "x": 9.0,
          "y": 97.0
        },
        "demand": 24.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_26": {
        "coordinates": {
          "x": 80.0,
          "y": 55.0
        },
        "demand": 2.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_27": {
        "coordinates": {
          "x": 57.0,
          "y": 69.0
        },
        "demand": 20.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_28": {
        "coordinates": {
          "x": 23.0,
          "y": 15.0
        },
        "demand": 15.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_29": {
        "coordinates": {
          "x": 20.0,
          "y": 70.0
        },
        "demand": 2.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_3": {
        "coordinates": {
          "x": 49.0,
          "y": 8.0
        },
        "demand": 6.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_30": {
        "coordinates": {
          "x": 85.0,
          "y": 60.0
        },
        "demand": 14.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_31": {
        "coordinates": {
          "x": 98.0,
          "y": 5.0
        },
        "demand": 9.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_4": {
        "coordinates": {
          "x": 13.0,
          "y": 7.0
        },
        "demand": 19.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_5": {
        "coordinates": {
          "x": 29.0,
          "y": 89.0
        },
        "demand": 7.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_6": {
        "coordinates": {
          "x": 58.0,
          "y": 30.0
        },
        "demand": 12.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_7": {
        "coordinates": {
          "x": 84.0,
          "y": 39.0
        },
        "demand": 16.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_8": {
        "coordinates": {
          "x": 14.0,
          "y": 24.0
        },
        "demand": 6.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "customer_9": {
        "coordinates": {
          "x": 2.0,
          "y": 39.0
        },
        "demand": 16.0,
        "due_time": 1100.0,
        "ready_time": 0.0,
        "service_time": 90.0
      },
      "deport": {
        "coordinates": {
          "x": 82.0,
          "y": 76.0
        },
        "demand": 0.0,
        "due_time": 1200.0,
        "ready_time": 0.0,
        "service_time": 0.0
      }
    },
    "benchmark": null
  },
  "P-n50-0": {
    "name": "P-n50-0",
    "tier": "large",
    "label": "P-n50-0 (50 Customers \u2022 Regional Fleet)",
    "subtitle": "50 customers across 500\u00d7500 grid \u2014 exact solvers time out; GA coordinates 2 trucks + drone swarms.",
    "vehicle_capacity": 25.0,
    "max_vehicle_number": 1,
    "light_vehicle_capacity": 8,
    "light_vehicle_range": 500,
    "default_pop": 80,
    "default_gen": 80,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 238.0,
          "y": 315.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_10": {
        "coordinates": {
          "x": 198.0,
          "y": 107.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_11": {
        "coordinates": {
          "x": 275.0,
          "y": 179.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_12": {
        "coordinates": {
          "x": 182.0,
          "y": 243.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_13": {
        "coordinates": {
          "x": 0.0,
          "y": 233.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_14": {
        "coordinates": {
          "x": 28.0,
          "y": 140.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_15": {
        "coordinates": {
          "x": 415.0,
          "y": 14.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_16": {
        "coordinates": {
          "x": 151.0,
          "y": 429.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_17": {
        "coordinates": {
          "x": 149.0,
          "y": 321.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_18": {
        "coordinates": {
          "x": 118.0,
          "y": 482.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_19": {
        "coordinates": {
          "x": 475.0,
          "y": 74.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_2": {
        "coordinates": {
          "x": 460.0,
          "y": 8.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_20": {
        "coordinates": {
          "x": 461.0,
          "y": 150.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_21": {
        "coordinates": {
          "x": 137.0,
          "y": 414.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_22": {
        "coordinates": {
          "x": 63.0,
          "y": 55.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_23": {
        "coordinates": {
          "x": 28.0,
          "y": 84.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_24": {
        "coordinates": {
          "x": 281.0,
          "y": 417.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_25": {
        "coordinates": {
          "x": 237.0,
          "y": 337.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_26": {
        "coordinates": {
          "x": 258.0,
          "y": 18.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_27": {
        "coordinates": {
          "x": 268.0,
          "y": 336.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_28": {
        "coordinates": {
          "x": 412.0,
          "y": 491.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_29": {
        "coordinates": {
          "x": 54.0,
          "y": 164.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_3": {
        "coordinates": {
          "x": 352.0,
          "y": 402.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_30": {
        "coordinates": {
          "x": 64.0,
          "y": 195.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_31": {
        "coordinates": {
          "x": 68.0,
          "y": 209.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_32": {
        "coordinates": {
          "x": 465.0,
          "y": 330.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_33": {
        "coordinates": {
          "x": 85.0,
          "y": 492.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_34": {
        "coordinates": {
          "x": 346.0,
          "y": 238.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_35": {
        "coordinates": {
          "x": 41.0,
          "y": 148.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_36": {
        "coordinates": {
          "x": 495.0,
          "y": 181.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_37": {
        "coordinates": {
          "x": 377.0,
          "y": 235.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_38": {
        "coordinates": {
          "x": 491.0,
          "y": 244.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_39": {
        "coordinates": {
          "x": 392.0,
          "y": 256.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_4": {
        "coordinates": {
          "x": 100.0,
          "y": 410.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_40": {
        "coordinates": {
          "x": 363.0,
          "y": 303.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_41": {
        "coordinates": {
          "x": 299.0,
          "y": 204.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_42": {
        "coordinates": {
          "x": 81.0,
          "y": 69.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_43": {
        "coordinates": {
          "x": 175.0,
          "y": 282.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_44": {
        "coordinates": {
          "x": 0.0,
          "y": 112.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_45": {
        "coordinates": {
          "x": 411.0,
          "y": 42.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_46": {
        "coordinates": {
          "x": 211.0,
          "y": 457.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_47": {
        "coordinates": {
          "x": 156.0,
          "y": 379.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_48": {
        "coordinates": {
          "x": 457.0,
          "y": 257.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_49": {
        "coordinates": {
          "x": 448.0,
          "y": 306.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_5": {
        "coordinates": {
          "x": 73.0,
          "y": 431.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_50": {
        "coordinates": {
          "x": 415.0,
          "y": 165.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_6": {
        "coordinates": {
          "x": 361.0,
          "y": 41.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_7": {
        "coordinates": {
          "x": 2.0,
          "y": 31.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_8": {
        "coordinates": {
          "x": 22.0,
          "y": 295.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_9": {
        "coordinates": {
          "x": 98.0,
          "y": 408.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "deport": {
        "coordinates": {
          "x": 0.0,
          "y": 0.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      }
    },
    "benchmark": null
  },
  "P-n100-0": {
    "name": "P-n100-0",
    "tier": "large",
    "label": "P-n100-0 (100 Customers \u2022 City-Scale Fleet)",
    "subtitle": "100 customers across 3 mothership trucks + parallel drone sorties evolved live in browser.",
    "vehicle_capacity": 35.0,
    "max_vehicle_number": 1,
    "light_vehicle_capacity": 8,
    "light_vehicle_range": 450,
    "default_pop": 60,
    "default_gen": 70,
    "nodes": {
      "customer_1": {
        "coordinates": {
          "x": 238.0,
          "y": 315.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_10": {
        "coordinates": {
          "x": 198.0,
          "y": 107.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_100": {
        "coordinates": {
          "x": 495.0,
          "y": 233.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_11": {
        "coordinates": {
          "x": 275.0,
          "y": 179.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_12": {
        "coordinates": {
          "x": 182.0,
          "y": 243.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_13": {
        "coordinates": {
          "x": 0.0,
          "y": 233.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_14": {
        "coordinates": {
          "x": 28.0,
          "y": 140.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_15": {
        "coordinates": {
          "x": 415.0,
          "y": 14.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_16": {
        "coordinates": {
          "x": 151.0,
          "y": 429.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_17": {
        "coordinates": {
          "x": 149.0,
          "y": 321.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_18": {
        "coordinates": {
          "x": 118.0,
          "y": 482.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_19": {
        "coordinates": {
          "x": 475.0,
          "y": 74.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_2": {
        "coordinates": {
          "x": 460.0,
          "y": 8.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_20": {
        "coordinates": {
          "x": 461.0,
          "y": 150.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_21": {
        "coordinates": {
          "x": 137.0,
          "y": 414.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_22": {
        "coordinates": {
          "x": 63.0,
          "y": 55.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_23": {
        "coordinates": {
          "x": 28.0,
          "y": 84.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_24": {
        "coordinates": {
          "x": 281.0,
          "y": 417.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_25": {
        "coordinates": {
          "x": 237.0,
          "y": 337.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_26": {
        "coordinates": {
          "x": 258.0,
          "y": 18.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_27": {
        "coordinates": {
          "x": 268.0,
          "y": 336.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_28": {
        "coordinates": {
          "x": 412.0,
          "y": 491.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_29": {
        "coordinates": {
          "x": 54.0,
          "y": 164.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_3": {
        "coordinates": {
          "x": 352.0,
          "y": 402.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_30": {
        "coordinates": {
          "x": 64.0,
          "y": 195.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_31": {
        "coordinates": {
          "x": 68.0,
          "y": 209.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_32": {
        "coordinates": {
          "x": 465.0,
          "y": 330.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_33": {
        "coordinates": {
          "x": 85.0,
          "y": 492.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_34": {
        "coordinates": {
          "x": 346.0,
          "y": 238.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_35": {
        "coordinates": {
          "x": 41.0,
          "y": 148.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_36": {
        "coordinates": {
          "x": 495.0,
          "y": 181.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_37": {
        "coordinates": {
          "x": 377.0,
          "y": 235.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_38": {
        "coordinates": {
          "x": 491.0,
          "y": 244.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_39": {
        "coordinates": {
          "x": 392.0,
          "y": 256.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_4": {
        "coordinates": {
          "x": 100.0,
          "y": 410.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_40": {
        "coordinates": {
          "x": 363.0,
          "y": 303.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_41": {
        "coordinates": {
          "x": 299.0,
          "y": 204.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_42": {
        "coordinates": {
          "x": 81.0,
          "y": 369.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_43": {
        "coordinates": {
          "x": 175.0,
          "y": 282.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_44": {
        "coordinates": {
          "x": 0.0,
          "y": 112.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_45": {
        "coordinates": {
          "x": 411.0,
          "y": 42.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_46": {
        "coordinates": {
          "x": 211.0,
          "y": 457.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_47": {
        "coordinates": {
          "x": 156.0,
          "y": 379.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_48": {
        "coordinates": {
          "x": 457.0,
          "y": 257.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_49": {
        "coordinates": {
          "x": 448.0,
          "y": 306.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_5": {
        "coordinates": {
          "x": 73.0,
          "y": 431.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_50": {
        "coordinates": {
          "x": 415.0,
          "y": 165.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_51": {
        "coordinates": {
          "x": 103.0,
          "y": 130.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_52": {
        "coordinates": {
          "x": 407.0,
          "y": 86.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_53": {
        "coordinates": {
          "x": 93.0,
          "y": 4.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_54": {
        "coordinates": {
          "x": 166.0,
          "y": 319.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_55": {
        "coordinates": {
          "x": 328.0,
          "y": 377.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_56": {
        "coordinates": {
          "x": 487.0,
          "y": 140.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_57": {
        "coordinates": {
          "x": 491.0,
          "y": 453.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_58": {
        "coordinates": {
          "x": 405.0,
          "y": 466.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_59": {
        "coordinates": {
          "x": 383.0,
          "y": 175.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_6": {
        "coordinates": {
          "x": 361.0,
          "y": 41.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_60": {
        "coordinates": {
          "x": 446.0,
          "y": 357.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_61": {
        "coordinates": {
          "x": 36.0,
          "y": 208.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_62": {
        "coordinates": {
          "x": 255.0,
          "y": 278.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_63": {
        "coordinates": {
          "x": 232.0,
          "y": 223.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_64": {
        "coordinates": {
          "x": 195.0,
          "y": 369.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_65": {
        "coordinates": {
          "x": 4.0,
          "y": 103.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_66": {
        "coordinates": {
          "x": 12.0,
          "y": 193.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_67": {
        "coordinates": {
          "x": 220.0,
          "y": 371.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_68": {
        "coordinates": {
          "x": 275.0,
          "y": 72.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_69": {
        "coordinates": {
          "x": 463.0,
          "y": 389.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_7": {
        "coordinates": {
          "x": 2.0,
          "y": 31.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_70": {
        "coordinates": {
          "x": 262.0,
          "y": 123.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_71": {
        "coordinates": {
          "x": 454.0,
          "y": 351.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_72": {
        "coordinates": {
          "x": 352.0,
          "y": 83.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_73": {
        "coordinates": {
          "x": 28.0,
          "y": 31.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_74": {
        "coordinates": {
          "x": 217.0,
          "y": 139.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_75": {
        "coordinates": {
          "x": 91.0,
          "y": 247.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_76": {
        "coordinates": {
          "x": 162.0,
          "y": 156.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_77": {
        "coordinates": {
          "x": 312.0,
          "y": 440.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_78": {
        "coordinates": {
          "x": 492.0,
          "y": 65.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_79": {
        "coordinates": {
          "x": 301.0,
          "y": 362.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_8": {
        "coordinates": {
          "x": 22.0,
          "y": 295.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_80": {
        "coordinates": {
          "x": 54.0,
          "y": 1.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_81": {
        "coordinates": {
          "x": 289.0,
          "y": 478.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_82": {
        "coordinates": {
          "x": 385.0,
          "y": 8.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_83": {
        "coordinates": {
          "x": 186.0,
          "y": 369.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_84": {
        "coordinates": {
          "x": 341.0,
          "y": 484.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_85": {
        "coordinates": {
          "x": 404.0,
          "y": 233.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_86": {
        "coordinates": {
          "x": 444.0,
          "y": 446.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_87": {
        "coordinates": {
          "x": 311.0,
          "y": 189.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_88": {
        "coordinates": {
          "x": 463.0,
          "y": 212.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_89": {
        "coordinates": {
          "x": 36.0,
          "y": 409.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_9": {
        "coordinates": {
          "x": 98.0,
          "y": 408.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_90": {
        "coordinates": {
          "x": 15.0,
          "y": 266.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_91": {
        "coordinates": {
          "x": 241.0,
          "y": 163.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_92": {
        "coordinates": {
          "x": 249.0,
          "y": 200.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_93": {
        "coordinates": {
          "x": 21.0,
          "y": 272.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_94": {
        "coordinates": {
          "x": 30.0,
          "y": 13.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_95": {
        "coordinates": {
          "x": 64.0,
          "y": 109.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_96": {
        "coordinates": {
          "x": 325.0,
          "y": 28.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_97": {
        "coordinates": {
          "x": 321.0,
          "y": 130.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_98": {
        "coordinates": {
          "x": 489.0,
          "y": 488.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "customer_99": {
        "coordinates": {
          "x": 216.0,
          "y": 207.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      },
      "deport": {
        "coordinates": {
          "x": 0.0,
          "y": 0.0
        },
        "demand": 1.0,
        "due_time": 25000.0,
        "ready_time": 0.0,
        "service_time": 5.0
      }
    },
    "benchmark": null
  }
};
