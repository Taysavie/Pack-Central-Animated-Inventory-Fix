const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 700,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.loadFile("index.html");
}

app.whenReady().then(createWindow);

// File selection (single)
ipcMain.handle("select-pack", async () => {
  const result = await dialog.showOpenDialog({
    filters: [{ name: "Minecraft Pack", extensions: ["mcpack"] }],
    properties: ["openFile", "multiSelections"]
  });

  if (result.canceled) return [];
  return result.filePaths;
});

// Pack fix (multiple)
ipcMain.handle("fix-pack", async (event, filePaths) => {
  try {
    if (!Array.isArray(filePaths)) filePaths = [filePaths];
    const outputs = [];

    for (let i = 0; i < filePaths.length; i++) {
      const filePath = filePaths[i];
      win.webContents.send("console", `Processing: ${path.basename(filePath)}`);

      const startTime = Date.now();
      const tempDir = path.join(app.getPath("temp"), "pack_fix");
      if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });

      win.webContents.send("progress", ((i / filePaths.length) * 100));

      const zip = new AdmZip(filePath);
      zip.extractAllTo(tempDir, true);

      const fileToDelete = path.join(tempDir, "uidx/animated_ui/modified_inventory_screen.uidx");
      const folderToDelete = path.join(tempDir, "uidx/inventory_screens");

      if (!fs.existsSync(fileToDelete) && !fs.existsSync(folderToDelete)) {
        win.webContents.send("console", `Animated Inventory Texture Pack not detected: ${path.basename(filePath)}`);
        continue;
      }

      if (fs.existsSync(fileToDelete)) fs.unlinkSync(fileToDelete);
      if (fs.existsSync(folderToDelete)) fs.rmSync(folderToDelete, { recursive: true, force: true });

      // Rebuild JSON
      const uiDefsPath = path.join(tempDir, "ui/_ui_defs.json");
      const inventoryPath = path.join(tempDir, "ui/inventory_screen.json");

      fs.writeFileSync(uiDefsPath, `{
  "ui_defs": [
    "uidx/animated_ui/custom_anim_inventory_bg.uidx",
    "uidx/animated_ui/inventory_bg_base.uidx"
  ]
}`);

      fs.writeFileSync(inventoryPath, `{
  "namespace": "crafting",

  "player_inventory@common.root_panel": {
    "layer": 4,
    "controls": [
      {
        "animated_bg@CrisXolt_anm_inventory_bg.inventory_bg_panel": {
          "layer": 10
        }
      },
      {
        "inventory_panel_top_half@$top_half_variant": {
          "layer": 11
        }
      },
      {
        "inventory_panel_bottom_half@common.inventory_panel_bottom_half": {
          "layer": 11,
          "$button_ref": "crafting.inventory_container_slot_button",
          "$background_images": "common.empty_panel"
        }
      },
      {
        "hotbar_grid@common.hotbar_grid_template": {
          "layer": 11,
          "$button_ref": "crafting.inventory_container_slot_button",
          "$background_images": "common.empty_panel"
        }
      }
    ]
  },

  "survival_panel_top_half": {
    "type": "panel",
    "size": [ "100%", "50%" ],
    "anchor_to": "top_left",
    "anchor_from": "top_left",
    "controls": [
      {
        "player_armor_panel@crafting.player_armor_panel": {
          "$background_images": "common.empty_panel"
        }
      },
      {
        "crafting_panel@crafting.crafting_panel_2x2": {
          "$background_images": "common.empty_panel"
        }
      }
    ]
  },

  "player_armor_panel": {
    "type": "panel",
    "size": [ 88, 83 ],
    "anchor_to": "top_left",
    "anchor_from": "top_left",
    "controls": [
      {
        "player_renderer_panel": {
          "type": "panel",
          "size": [ 30, 30 ],
          "offset": [ 38, 21 ],
          "anchor_from": "top_left",
          "anchor_to": "top_left",
          "controls": [
            {
              "player_renderer": {
                "type": "custom",
                "renderer": "live_player_renderer",
                "property_bag": {
                  "#look_at_cursor": true
                },
                "animation_reset_name": "screen_animation_reset",
                "anims": [
                  "@common.screen_exit_size_animation_push",
                  "@common.screen_exit_size_animation_pop",
                  "@common.screen_entrance_size_animation_push",
                  "@common.screen_entrance_size_animation_pop"
                ],
                "layer": 8,
                "anchor_from": "center",
                "anchor_to": "center"
              }
            }
          ]
        }
      },
      {
        "armor_grid": {
          "type": "grid",
          "layer": 1,
          "size": [ 18, 72 ],
          "anchor_from": "top_left",
          "anchor_to": "top_left",
          "offset": [ 7, 7 ],
          "grid_dimensions": [ 1, 4 ],
          "$item_collection_name": "armor_items",
          "collection_name": "$item_collection_name",
          "controls": [
            {
              "head_grid_item@common.container_item": {
                "grid_position": [ 0, 0 ],
                "$cell_overlay_ref": "crafting.armor_overlay_helmet",
                "$button_ref": "crafting.no_coalesce_container_slot_button",
                "$background_images": "common.empty_panel",
                "$focus_id_binding_type": "none",
                "$focus_id": "armor_item_head",
                "$focus_override_right_binding_type": "none",
                "$focus_override_right": "crafting_input_top_left"
              }
            },
            {
              "chest_grid_item@common.container_item": {
                "grid_position": [ 0, 1 ],
                "$cell_overlay_ref": "crafting.armor_overlay_chest",
                "$button_ref": "crafting.no_coalesce_container_slot_button",
                "$background_images": "common.empty_panel",
                "$focus_id_binding_type": "none",
                "$focus_id": "armor_item_chest",
                "$focus_override_right_binding_type": "none",
                "$focus_override_right": "crafting_input_top_left"
              }
            },
            {
              "legs_grid_item@common.container_item": {
                "grid_position": [ 0, 2 ],
                "$cell_overlay_ref": "crafting.armor_overlay_legs",
                "$button_ref": "crafting.no_coalesce_container_slot_button",
                "$background_images": "common.empty_panel",
                "$focus_id_binding_type": "none",
                "$focus_id": "armor_item_legs",
                "$focus_override_right_binding_type": "none",
                "$focus_override_right": "crafting_input_mid_left"
              }
            },
            {
              "feet_grid_item@common.container_item": {
                "grid_position": [ 0, 3 ],
                "$cell_overlay_ref": "crafting.armor_image_feet",
                "$button_ref": "crafting.no_coalesce_container_slot_button",
                "$background_images": "common.empty_panel",
                "$focus_id_binding_type": "none",
                "$focus_id": "armor_item_feet",
                "$focus_override_right_binding_type": "none",
                "$focus_override_right": "offhand_items0"
              }
            }
          ]
        }
      },
      {
        "offhand_grid": {
          "type": "grid",
          "layer": 1,
          "size": [ 18, 18 ],
          "anchor_from": "top_left",
          "anchor_to": "top_left",
          "offset": [ 79, 61 ],
          "grid_dimensions": [ 1, 1 ],
          "$item_collection_name": "offhand_items",
          "collection_name": "$item_collection_name",
          "controls": [
            {
              "offhand_grid_item@common.container_item": {
                "grid_position": [ 0, 0 ],
                "$cell_overlay_ref": "crafting.armor_overlay_shield",
                "$button_ref": "crafting.no_coalesce_container_slot_button",
                "$background_images": "common.empty_panel",
                "$focus_override_left_binding_type": "none",
                "$focus_override_left": "armor_item_feet"
              }
            }
          ]
        }
      }
    ]
  },

  "crafting_input_grid_item@crafting.inventory_container_item": {
    "$item_collection_name": "crafting_input_items",
    "$background_images": "common.empty_panel",
    "$item_renderer_binding_condition": "always",
    "$button_ref": "crafting.inventory_container_slot_button"
  },

  "output_grid_2x2": {
    "type": "grid",
    "grid_dimensions": [ 1, 1 ],
    "collection_name": "crafting_output_items",
    "anchor_from": "top_left",
    "anchor_to": "top_left",
    "size": [ 18, 18 ],
    "controls": [
      {
        "work_bench_output@crafting.inventory_container_item": {
          "$item_collection_name": "crafting_output_items",
          "$button_ref": "crafting.output_no_coalesce_container_slot_button",
          "$background_images": "common.empty_panel",
          "$item_renderer_binding_condition": "always",
          "$stack_count_binding_condition": "always",
          "$focus_id_binding_type": "none",
          "$focus_id": "crafting_output_item",
          "$focus_override_left_binding_type": "none",
          "$focus_override_left": "crafting_input_top_right",
          "$focus_override_up_binding_type": "none",
          "$focus_override_up": "help_button"
        }
      }
    ]
  }
}`);

      // Zip back
      const newZip = new AdmZip();
      newZip.addLocalFolder(tempDir);
      const output = filePath.replace(".mcpack", "_fixed.mcpack");
      newZip.writeZip(output);
      outputs.push(output);

      const timeTaken = ((Date.now() - startTime) / 1000).toFixed(2);
      win.webContents.send("console", `Pack fixed: ${path.basename(output)} (took ${timeTaken}s)`);

      // Update progress
      win.webContents.send("progress", (((i + 1) / filePaths.length) * 100));

      // Auto-open folder
      shell.showItemInFolder(output);
    }

    return { status: "done", outputs };
  } catch (e) {
    return { status: "error", error: e.message };
  }
});