import type { CSSProperties } from "react";
import type { GuideColor } from "../data/guide-colors";

type Props = {
  colors: GuideColor[];
  className?: string;
};

export default function ColorSwatchGrid({ colors, className = "color-grid color-grid--grounds" }: Props) {
  return (
    <div className={className}>
      {colors.map((color) => (
        <button className="color" type="button" data-name={color.name} data-hex={color.hex} key={color.name}>
          <span className="color-chip" style={{ "--chip": color.hex } as CSSProperties} />
          <span className="color-body">
            <strong>{color.name}</strong>
            <code>{color.hex}</code>
            <small>{color.use}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
