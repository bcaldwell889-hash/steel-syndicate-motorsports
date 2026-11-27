export default {
  "vehicle_logbook": {
    "title": "Vehicle Logbook",
    "fields": [
      [
        "title",
        "Work / record",
        "text",
        true
      ],
      [
        "kind",
        "Type",
        "Maintenance|Repair|Modification|Inspection",
        true
      ],
      [
        "record_date",
        "Date",
        "date",
        true
      ],
      [
        "odometer",
        "Mileage",
        "number",
        false
      ],
      [
        "next_service",
        "Next service date",
        "date",
        false
      ],
      [
        "notes",
        "Details",
        "textarea",
        false
      ],
      [
        "event_id",
        "Event",
        "ref:competition_events",
        false
      ],
      [
        "part_id",
        "Build part",
        "ref:build_parts",
        false
      ]
    ]
  },
  "vehicle_specifications": {
    "title": "Technical Specifications",
    "fields": [
      [
        "title",
        "Specification",
        "text",
        true
      ],
      [
        "value",
        "Value / units",
        "text",
        true
      ],
      [
        "notes",
        "Source / verification",
        "textarea",
        false
      ]
    ]
  },
  "vehicle_components": {
    "title": "Installed Components",
    "fields": [
      [
        "title",
        "Component",
        "text",
        true
      ],
      [
        "installed",
        "Installed date",
        "date",
        false
      ],
      [
        "next_service",
        "Next service",
        "date",
        false
      ],
      [
        "notes",
        "Part number / interval",
        "textarea",
        false
      ]
    ]
  },
  "vehicle_setups": {
    "title": "Vehicle Setups",
    "fields": [
      [
        "title",
        "Setup name",
        "text",
        true
      ],
      [
        "record_date",
        "Date",
        "date",
        false
      ],
      [
        "notes",
        "Alignment, suspension, pressures",
        "textarea",
        false
      ],
      [
        "event_id",
        "Event",
        "ref:competition_events",
        false
      ]
    ]
  },
  "competition_events": {
    "title": "Events",
    "fields": [
      [
        "title",
        "Event name",
        "text",
        true
      ],
      [
        "kind",
        "Discipline",
        "Rallycross|Stage rally|Practice",
        true
      ],
      [
        "record_date",
        "Event date",
        "date",
        true
      ],
      [
        "location",
        "Location",
        "text",
        false
      ],
      [
        "registration_deadline",
        "Registration deadline",
        "date",
        false
      ],
      [
        "status",
        "Status",
        "Planned|Registered|Completed|Cancelled",
        true
      ],
      [
        "result",
        "Results / times",
        "textarea",
        false
      ],
      [
        "notes",
        "Notes",
        "textarea",
        false
      ]
    ]
  },
  "competition_checklists": {
    "title": "Preparation",
    "fields": [
      [
        "event_id",
        "Event",
        "ref:competition_events",
        true
      ],
      [
        "title",
        "Requirement",
        "text",
        true
      ],
      [
        "status",
        "Status",
        "Pending|Complete",
        true
      ]
    ]
  },
  "competition_crew": {
    "title": "Event Crew",
    "fields": [
      [
        "event_id",
        "Event",
        "ref:competition_events",
        true
      ],
      [
        "crew_id",
        "Crew member",
        "ref:crew_profiles",
        true
      ],
      [
        "title",
        "Assignment",
        "text",
        true
      ]
    ]
  },
  "competition_expenses": {
    "title": "Event Expenses",
    "fields": [
      [
        "event_id",
        "Event",
        "ref:competition_events",
        true
      ],
      [
        "title",
        "Expense",
        "text",
        true
      ],
      [
        "amount",
        "USD",
        "number",
        true
      ]
    ]
  },
  "competition_reviews": {
    "title": "Post-event Reviews",
    "fields": [
      [
        "event_id",
        "Event",
        "ref:competition_events",
        true
      ],
      [
        "title",
        "Issue / observation",
        "text",
        true
      ],
      [
        "notes",
        "Corrective action",
        "textarea",
        false
      ],
      [
        "task_id",
        "Build task",
        "ref:build_tasks",
        false
      ]
    ]
  },
  "service_inventory": {
    "title": "Service Inventory",
    "fields": [
      [
        "title",
        "Item",
        "text",
        true
      ],
      [
        "kind",
        "Category",
        "Spare|Tool|Consumable|Equipment",
        true
      ],
      [
        "quantity",
        "Quantity",
        "number",
        true
      ],
      [
        "minimum",
        "Minimum stock",
        "number",
        true
      ],
      [
        "location",
        "Storage location",
        "text",
        false
      ],
      [
        "notes",
        "Part number / notes",
        "textarea",
        false
      ]
    ]
  },
  "event_packing_lists": {
    "title": "Packing Lists",
    "fields": [
      [
        "event_id",
        "Event",
        "ref:competition_events",
        true
      ],
      [
        "item_id",
        "Inventory item",
        "ref:service_inventory",
        true
      ],
      [
        "quantity",
        "Required quantity",
        "number",
        true
      ],
      [
        "status",
        "Status",
        "Pending|Packed",
        true
      ]
    ]
  }
}