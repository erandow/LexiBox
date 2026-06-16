import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Suggestions } from "./Suggestions";

describe("Suggestions", () => {
  afterEach(cleanup);

  it("renders nothing when there are no suggestions", () => {
    const { container } = render(<Suggestions words={[]} onSelect={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders each suggestion and invokes onSelect when clicked", () => {
    const onSelect = vi.fn();
    render(<Suggestions words={["receive", "relieve"]} onSelect={onSelect} />);

    expect(screen.getByRole("button", { name: "receive" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "relieve" }));
    expect(onSelect).toHaveBeenCalledWith("relieve");
  });
});
