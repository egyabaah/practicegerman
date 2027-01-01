import { Button } from "@/components/ui/button";
import { Languages, MessageSquareText, Volume2 } from "lucide-react";
import { FeatureItem } from "@/components/features/FeatureItem";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
    return (
        <div id="home-container">
            <section id="hero">
                <div id="grid-container" className="flex items-center justify-center lg:p-5 mb-12">
                {/* Main Grid - 2 columns on large screens, 2 rows on small screens*/}
                    <div className="grid grid-cols-1 lg:grid-cols-2 lg:h-dvh">
                        {/* Left Column / First Row */}
                        <div className="text-center flex justify-center items-center w-full min-h-screen lg:h-full">
                            <div className="p-5 md:p-0">
                                <h1 className="text-4xl text-main-text font-bold tracking-tight sm:text-6xl mb-4">
                                    Master German with{" "}
                                    <span className="text-primary">PracticeGerman</span>
                                </h1>
                                <p className="text-xl text-main-text max-w-2xl mx-auto mb-8">
                                    Write a few sentences in German and get corrections, explanations and more natural ways to say it.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                    <Button asChild size="lg" className="text-lg px-8 py-6">
                                        <Link href="/practice">
                                                Start practising
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column / Second Row */} 
                        <div className="bg-background-brand text-center overflow-hidden flex justify-center items-center w-full min-h-screen lg:h-full rounded-xl">
                            <div className="relative w-full h-full overflow-hidden shadow animate-wiggle lg:rounded-xl">
                <Image
                                    src="https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=1600&auto=format&fit=crop"
                                    alt=""
                                    fill
                    priority
                                    className="object-cover transition-transform duration-700 ease-out hover:scale-105"
                                    sizes="(min-width: 1000px) 50vw, 100vw"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 1x3 grid Additional Features Section */}
            <section id="feature-item-grid">
                <div className="text-center items-center justify-center bg-background-brand py-12">
                    <h2 className="text-3xl font-bold mb-4">Why Choose <span className="text-primary">PracticeGerman</span>?</h2>
                    <div className="grid items-center justify-center  grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                        <FeatureItem
                            icon={MessageSquareText}
                            title="Feedback on your own sentences"
                            description="Write about your day and see what to correct and why."
                        />
                        <FeatureItem
                            icon={Languages}
                            title="Your level, your language"
                            description="Choose a level from A1 to C2 and the language you want the explanations in."
                        />
                        <FeatureItem
                            icon={Volume2}
                            title="Listen along"
                            description="Play the corrected sentences and follow the highlighted words."
                        />
                    </div>
                </div>
            </section>
        </div>
    );
}
