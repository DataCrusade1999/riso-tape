"use client";
import { type FormEvent, useState } from "react";
import { Button, CallToAction, Counter, CounterGroup, Grid, GridItem, Panel, StatusBadge, TextField } from "@datacrusade1999/riso-tape/react";
import "./bands-launch.css";

const FEATURES = [
  { title: "Everyone adds", text: "Share one link. Friends add tracks from their phones, no account needed." },
  { title: "The room votes", text: "Tap up or down. The next track is whatever the room wants most." },
  { title: "It never stops", text: "When the queue runs dry, the mix keeps going in the same mood." },
];

export function BandsLaunch() {
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
    const valid = email.value !== "" && email.validity.valid;
    setError(valid ? undefined : "Enter an email address, such as you@example.com.");
    setMessage(valid ? "Nothing was sent: Mixtape is made up." : "");
  };

  return (
    <div className="launch">
      <Panel className="launch__main" aria-labelledby="launch-title">
        <div className="launch__pitch">
          <StatusBadge status="live" label="Live now" sticker />
          <h3 id="launch-title">Turn any playlist into a party.</h3>
          <p>Everyone adds a track, the mix plays itself, and the room votes on what comes next. Mixtape is a made-up product.</p>
          <form aria-label="Start a mix" noValidate onSubmit={onSubmit}>
            <TextField label="Email" name="email" type="email" placeholder="you@example.com" helper="One email when your first mix is ready." error={error} />
            <CallToAction type="submit" sticker="Free">
              Start a mix
            </CallToAction>
          </form>
          <p role="status" aria-label="Sign-up">
            {message}
          </p>
          <Button variant="ghost" asChild>
            <a href="#how-it-works">See how it works</a>
          </Button>
        </div>

        <div className="launch__proof">
          <Panel shadow="nested">
            <CounterGroup>
              <Counter label="Mixes playing now" value={2340} delta="+118 in the last hour" />
              <Counter label="Tracks added today" value={81226} delta="by 9,402 people" />
            </CounterGroup>
          </Panel>
          <Panel shadow="nested" className="launch__mix">
            <h4>Friday night</h4>
            <p>31 tracks, 2 hours. 12 friends adding.</p>
            <StatusBadge status="live" />
          </Panel>
          <Panel shadow="nested" className="launch__mix">
            <h4>Sunday slow</h4>
            <p>14 tracks, 52 minutes. Back after lunch.</p>
            <StatusBadge status="paused" />
          </Panel>
        </div>
      </Panel>

      <Grid id="how-it-works">
        {FEATURES.map((feature) => (
          <GridItem key={feature.title} span={{ md: 4 }}>
            <Panel className="launch__feature">
              <h4>{feature.title}</h4>
              <p>{feature.text}</p>
            </Panel>
          </GridItem>
        ))}
      </Grid>
    </div>
  );
}
