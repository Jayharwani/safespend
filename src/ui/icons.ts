/** Material Symbols Rounded, weight 500. Only the ones in use are imported. */
import home from "@material-symbols/svg-500/rounded/home.svg?raw";
import homeFill from "@material-symbols/svg-500/rounded/home-fill.svg?raw";
import wifi from "@material-symbols/svg-500/rounded/wifi.svg?raw";
import wifiFill from "@material-symbols/svg-500/rounded/wifi-fill.svg?raw";
import call from "@material-symbols/svg-500/rounded/call.svg?raw";
import callFill from "@material-symbols/svg-500/rounded/call-fill.svg?raw";
import bolt from "@material-symbols/svg-500/rounded/bolt.svg?raw";
import boltFill from "@material-symbols/svg-500/rounded/bolt-fill.svg?raw";
import shield from "@material-symbols/svg-500/rounded/shield.svg?raw";
import shieldFill from "@material-symbols/svg-500/rounded/shield-fill.svg?raw";
import directions_car from "@material-symbols/svg-500/rounded/directions_car.svg?raw";
import directions_carFill from "@material-symbols/svg-500/rounded/directions_car-fill.svg?raw";
import play_circle from "@material-symbols/svg-500/rounded/play_circle.svg?raw";
import play_circleFill from "@material-symbols/svg-500/rounded/play_circle-fill.svg?raw";
import receipt_long from "@material-symbols/svg-500/rounded/receipt_long.svg?raw";
import receipt_longFill from "@material-symbols/svg-500/rounded/receipt_long-fill.svg?raw";
import payments from "@material-symbols/svg-500/rounded/payments.svg?raw";
import paymentsFill from "@material-symbols/svg-500/rounded/payments-fill.svg?raw";
import bar_chart from "@material-symbols/svg-500/rounded/bar_chart.svg?raw";
import bar_chartFill from "@material-symbols/svg-500/rounded/bar_chart-fill.svg?raw";
import settings from "@material-symbols/svg-500/rounded/settings.svg?raw";
import settingsFill from "@material-symbols/svg-500/rounded/settings-fill.svg?raw";
import restaurant from "@material-symbols/svg-500/rounded/restaurant.svg?raw";
import local_cafe from "@material-symbols/svg-500/rounded/local_cafe.svg?raw";
import shopping_bag from "@material-symbols/svg-500/rounded/shopping_bag.svg?raw";
import directions_bus from "@material-symbols/svg-500/rounded/directions_bus.svg?raw";
import more_horiz from "@material-symbols/svg-500/rounded/more_horiz.svg?raw";
import add from "@material-symbols/svg-500/rounded/add.svg?raw";
import check from "@material-symbols/svg-500/rounded/check.svg?raw";
import backspace from "@material-symbols/svg-500/rounded/backspace.svg?raw";
import arrow_back from "@material-symbols/svg-500/rounded/arrow_back.svg?raw";
import chevron_right from "@material-symbols/svg-500/rounded/chevron_right.svg?raw";
import account_balance_wallet from "@material-symbols/svg-500/rounded/account_balance_wallet.svg?raw";
import calendar_month from "@material-symbols/svg-500/rounded/calendar_month.svg?raw";
import currency_exchange from "@material-symbols/svg-500/rounded/currency_exchange.svg?raw";
import notifications from "@material-symbols/svg-500/rounded/notifications.svg?raw";
import lightbulb from "@material-symbols/svg-500/rounded/lightbulb.svg?raw";
import mobile_arrow_down from "@material-symbols/svg-500/rounded/mobile_arrow_down.svg?raw";
import edit from "@material-symbols/svg-500/rounded/edit.svg?raw";
import download from "@material-symbols/svg-500/rounded/download.svg?raw";
import upload from "@material-symbols/svg-500/rounded/upload.svg?raw";
import trash from "@material-symbols/svg-500/rounded/delete.svg?raw";

const outlined = {
  home, wifi, call, bolt, shield, directions_car, play_circle, receipt_long, payments, bar_chart, settings, restaurant, local_cafe,
  shopping_bag, directions_bus, more_horiz, add, check, backspace, arrow_back, chevron_right, account_balance_wallet, calendar_month,
  currency_exchange, notifications, lightbulb, mobile_arrow_down, edit, download, upload, delete: trash,
};
const filled: Partial<Record<IconName, string>> = {
  home: homeFill, wifi: wifiFill, call: callFill, bolt: boltFill, shield: shieldFill, directions_car: directions_carFill,
  play_circle: play_circleFill, receipt_long: receipt_longFill, payments: paymentsFill, bar_chart: bar_chartFill, settings: settingsFill,
};

export type IconName = keyof typeof outlined;

/** The outline of an icon, on a 960 grid that starts at 0, -960. */
export const iconPath = (name: IconName, fill = false): string =>
  /\sd="([^"]+)"/.exec((fill && filled[name]) || outlined[name])![1];

/** What a bill is called, and its icon. These are also the tiles you pick from. */
export const BILLS: Record<string, IconName> = {
  Rent: "home", Wifi: "wifi", Phone: "call", Power: "bolt", Insurance: "shield", Car: "directions_car", Streaming: "play_circle", Other: "receipt_long",
};
export const SPENDS: Record<string, IconName> = {
  Food: "restaurant", Coffee: "local_cafe", Shopping: "shopping_bag", Transport: "directions_bus", Other: "more_horiz",
};
export const billIcon = (name: string): IconName => BILLS[name] ?? "receipt_long";
export const spendIcon = (name: string): IconName => SPENDS[name] ?? "more_horiz";
