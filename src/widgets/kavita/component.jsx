import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import { isNumber, wantsField } from "./kavita-utils";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const DEFAULT_FIELDS = ["seriesCount", "totalFiles"];
const DASH = "—";

const NUMBER_FIELDS = [
  "seriesCount",
  "volumeCount",
  "chapterCount",
  "totalFiles",
  "totalGenres",
  "totalTags",
  "totalPeople",
];

export default function Component({ service: configuredService }) {
  const { t } = useTranslation();
  const service = withWidgetFields(configuredService, DEFAULT_FIELDS, 11);
  const { widget } = service;

  const { data: kavitaData, error: kavitaError } = useWidgetAPI(widget, "info");
  // optional requests: an error here only turns the matching value into a dash
  const { data: versionData } = useWidgetAPI(widget, wantsField(widget, "version") ? "version" : "");
  const { data: updateData } = useWidgetAPI(widget, wantsField(widget, "update") ? "update" : "");

  if (kavitaError) {
    return <Container service={service} error={kavitaError} />;
  }

  if (!kavitaData) {
    return (
      <Container service={service}>
        {NUMBER_FIELDS.map((field) => (
          <Block key={field} label={`kavita.${field}`} />
        ))}
        <Block label="kavita.totalSize" />
        <Block label="kavita.totalReadingTime" />
        <Block label="kavita.version" />
        <Block label="kavita.update" />
      </Container>
    );
  }

  const number = (value) => (isNumber(value) ? t("common.number", { value }) : DASH);

  let update = DASH;
  if (updateData) {
    update = updateData.updateAvailable
      ? t("kavita.update_available", { version: updateData.updateVersion ?? "" })
      : t("kavita.up_to_date");
  }

  return (
    <Container service={service}>
      {NUMBER_FIELDS.map((field) => (
        <Block key={field} label={`kavita.${field}`} value={number(kavitaData[field])} />
      ))}
      <Block
        label="kavita.totalSize"
        value={isNumber(kavitaData.totalSize) ? t("common.bbytes", { value: kavitaData.totalSize }) : DASH}
      />
      <Block
        label="kavita.totalReadingTime"
        value={
          isNumber(kavitaData.totalReadingTime)
            ? `${t("common.number", { value: kavitaData.totalReadingTime, maximumFractionDigits: 0 })} ${t("kavita.hours")}`
            : DASH
        }
      />
      <Block label="kavita.version" value={versionData?.version ?? DASH} />
      <Block label="kavita.update" value={update} />
    </Container>
  );
}
