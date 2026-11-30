import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { isNumeric } from "./floppy-utils";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["total", "tv", "movie", "hours"];
const DASH = "—";

function wantsField(widget, name) {
  let fields = widget?.fields;
  if (typeof fields === "string") {
    try {
      fields = JSON.parse(fields);
    } catch {
      return false;
    }
  }
  return Array.isArray(fields) && (fields.includes(name) || fields.includes(`floppy.${name}`));
}

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS, 8);
  const { widget } = service;

  const { data: statsData, error: statsError } = useWidgetAPI(widget, "statistics");
  // optional request: an error here only turns the value into a dash
  const { data: infoData } = useWidgetAPI(widget, wantsField(widget, "version") ? "info" : "");

  if (statsError) {
    return <Container service={service} error={statsError} />;
  }

  if (!statsData) {
    return (
      <Container service={service}>
        <Block label="floppy.total" />
        <Block label="floppy.movie" />
        <Block label="floppy.tv" />
        <Block label="floppy.anime" />
        <Block label="floppy.game" />
        <Block label="floppy.book" />
        <Block label="floppy.hours" />
        <Block label="floppy.version" />
      </Container>
    );
  }

  // the statistics are still being built on the server: show dashes, not zeros
  const number = (value) => (!statsData.building && isNumeric(value) ? t("common.number", { value }) : DASH);

  return (
    <Container service={service}>
      <Block label="floppy.total" value={number(statsData.total)} />
      <Block label="floppy.movie" value={number(statsData.movie)} />
      <Block label="floppy.tv" value={number(statsData.tv)} />
      <Block label="floppy.anime" value={number(statsData.anime)} />
      <Block label="floppy.game" value={number(statsData.game)} />
      <Block label="floppy.book" value={number(statsData.book)} />
      <Block
        label="floppy.hours"
        value={
          !statsData.building && isNumeric(statsData.hours)
            ? `${t("common.number", { value: statsData.hours, maximumFractionDigits: 0 })} ${t("floppy.hours_unit")}`
            : DASH
        }
      />
      <Block label="floppy.version" value={infoData?.version ?? DASH} />
    </Container>
  );
}
