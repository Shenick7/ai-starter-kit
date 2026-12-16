import { test } from "node:test";
import assert from "node:assert/strict";
import { serializeJsonLd } from "./json-ld";

test("a title containing </script> cannot close the script tag", () => {
  const out = serializeJsonLd({ name: "Bad </script><img src=x onerror=alert(1)> title" });
  assert.ok(!out.includes("</script>"));
  assert.ok(!out.includes("<"));
  assert.ok(!out.includes(">"));
});

test("escaped output parses back to exactly the same data", () => {
  const data = {
    "@type": "ItemList",
    name: "Tom & Jerry <prompts> \u2028 line \u2029 para",
    items: ["a < b", "c > d", "e & f", "हिंदी", "தமிழ்"],
  };
  assert.deepEqual(JSON.parse(serializeJsonLd(data)), data);
});

test("plain data is unchanged apart from escapes", () => {
  const data = { "@context": "https://schema.org", "@type": "WebSite", name: "AI Starter Kit" };
  assert.equal(serializeJsonLd(data), JSON.stringify(data));
});
