export type EventItem = {
    title: string;
    image: string;
    slug: String;
    location: string;
    date: String;
    time: String;
}

export const events: EventItem[] = [
    {
        title: "FOSDEM 2027",
        image: "/images/event1.png",
        slug: "fosdem-2027",
        location: "Brussels, Belgium",
        date: "January 30–31, 2027",
        time: "TBA",
    },
    {
        title: "PyCon US 2027",
        image: "/images/event2.png",
        slug: "pycon-us-2027",
        location: "Long Beach, California",
        date: "May 12–18, 2027",
        time: "TBA",
    },
    {
        title: "KubeCon + CloudNativeCon Europe 2027",
        image: "/images/event3.png",
        slug: "kubecon-cloudnativecon-europe-2027",
        location: "Barcelona, Spain",
        date: "March 15–18, 2027",
        time: "TBA",
    },
    {
        title: "React Summit 2027",
        image: "/images/event4.png",
        slug: "react-summit-2027",
        location: "Amsterdam, Netherlands",
        date: "May 21 & 25, 2027",
        time: "TBA",
    },
    {
        title: "Devoxx France 2027",
        image: "/images/event5.png",
        slug: "devoxx-france-2027",
        location: "Paris, France",
        date: "April 7–9, 2027",
        time: "TBA",
    },
    {
        title: "QCon London 2027",
        image: "/images/event6.png",
        slug: "qcon-london-2027",
        location: "London, United Kingdom",
        date: "April 13–15, 2027",
        time: "TBA",
    },
];