import React from "react";

export function BrandStoryRichText() {
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 text-center md:px-8 md:py-14">
      <div className="mx-auto max-w-2xl">
        <p className="brand_font text-lg text-[#163832] md:text-xl">
          Elegant. Functional. Sustainable.
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#163832] md:text-5xl leading-tight">
          Texture you can feel.
          <br />
          Minimalist by{" "}
          <span className="brand_font font-normal text-[#4ba89b]">design</span>
        </h2>
      </div>
    </section>
  );
}
