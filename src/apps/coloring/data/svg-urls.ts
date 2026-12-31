// Geduma Kids Library — Shared SVG asset URLs for the 80 line-art coloring drawings.
//
// Single source of truth for the line-art image used by the drawing canvas and
// by the category/drawing card previews (US-8). The 11th free-draw blank-canvas
// item has no SVG and is intentionally absent from this map.

import catSvgUrl from '../drawings/animals/cat.svg'
import dogSvgUrl from '../drawings/animals/dog.svg'
import rabbitSvgUrl from '../drawings/animals/rabbit.svg'
import birdSvgUrl from '../drawings/animals/bird.svg'
import fishSvgUrl from '../drawings/animals/fish.svg'
import turtleSvgUrl from '../drawings/animals/turtle.svg'
import elephantSvgUrl from '../drawings/animals/elephant.svg'
import lionSvgUrl from '../drawings/animals/lion.svg'
import carSvgUrl from '../drawings/vehicles/car.svg'
import busSvgUrl from '../drawings/vehicles/bus.svg'
import bikeSvgUrl from '../drawings/vehicles/bike.svg'
import planeSvgUrl from '../drawings/vehicles/plane.svg'
import boatSvgUrl from '../drawings/vehicles/boat.svg'
import trainSvgUrl from '../drawings/vehicles/train.svg'
import truckSvgUrl from '../drawings/vehicles/truck.svg'
import rocketSvgUrl from '../drawings/vehicles/rocket.svg'
import appleSvgUrl from '../drawings/fruits/apple.svg'
import bananaSvgUrl from '../drawings/fruits/banana.svg'
import orangeSvgUrl from '../drawings/fruits/orange.svg'
import strawberrySvgUrl from '../drawings/fruits/strawberry.svg'
import grapeSvgUrl from '../drawings/fruits/grape.svg'
import pearSvgUrl from '../drawings/fruits/pear.svg'
import watermelonSvgUrl from '../drawings/fruits/watermelon.svg'
import kiwiSvgUrl from '../drawings/fruits/kiwi.svg'
import treeSvgUrl from '../drawings/nature/tree.svg'
import flowerSvgUrl from '../drawings/nature/flower.svg'
import sunSvgUrl from '../drawings/nature/sun.svg'
import moonSvgUrl from '../drawings/nature/moon.svg'
import cloudSvgUrl from '../drawings/nature/cloud.svg'
import rainbowSvgUrl from '../drawings/nature/rainbow.svg'
import leafSvgUrl from '../drawings/nature/leaf.svg'
import mountainSvgUrl from '../drawings/nature/mountain.svg'
import tRexSvgUrl from '../drawings/dinosaurs/t-rex.svg'
import triceratopsSvgUrl from '../drawings/dinosaurs/triceratops.svg'
import stegosaurusSvgUrl from '../drawings/dinosaurs/stegosaurus.svg'
import brachiosaurusSvgUrl from '../drawings/dinosaurs/brachiosaurus.svg'
import velociraptorSvgUrl from '../drawings/dinosaurs/velociraptor.svg'
import pterodactylSvgUrl from '../drawings/dinosaurs/pterodactyl.svg'
import spinosaurusSvgUrl from '../drawings/dinosaurs/spinosaurus.svg'
import ankylosaurusSvgUrl from '../drawings/dinosaurs/ankylosaurus.svg'
import whaleSvgUrl from '../drawings/ocean/whale.svg'
import sharkSvgUrl from '../drawings/ocean/shark.svg'
import dolphinSvgUrl from '../drawings/ocean/dolphin.svg'
import octopusSvgUrl from '../drawings/ocean/octopus.svg'
import crabSvgUrl from '../drawings/ocean/crab.svg'
import seahorseSvgUrl from '../drawings/ocean/seahorse.svg'
import jellyfishSvgUrl from '../drawings/ocean/jellyfish.svg'
import starfishSvgUrl from '../drawings/ocean/starfish.svg'
import planetSvgUrl from '../drawings/space/planet.svg'
import starSvgUrl from '../drawings/space/star.svg'
import astronautSvgUrl from '../drawings/space/astronaut.svg'
import alienSvgUrl from '../drawings/space/alien.svg'
import ufoSvgUrl from '../drawings/space/ufo.svg'
import cometSvgUrl from '../drawings/space/comet.svg'
import telescopeSvgUrl from '../drawings/space/telescope.svg'
import satelliteSvgUrl from '../drawings/space/satellite.svg'
import cowSvgUrl from '../drawings/farm/cow.svg'
import pigSvgUrl from '../drawings/farm/pig.svg'
import sheepSvgUrl from '../drawings/farm/sheep.svg'
import horseSvgUrl from '../drawings/farm/horse.svg'
import chickenSvgUrl from '../drawings/farm/chicken.svg'
import duckSvgUrl from '../drawings/farm/duck.svg'
import goatSvgUrl from '../drawings/farm/goat.svg'
import donkeySvgUrl from '../drawings/farm/donkey.svg'
import cakeSvgUrl from '../drawings/sweets/cake.svg'
import icecreamSvgUrl from '../drawings/sweets/icecream.svg'
import donutSvgUrl from '../drawings/sweets/donut.svg'
import cookieSvgUrl from '../drawings/sweets/cookie.svg'
import candySvgUrl from '../drawings/sweets/candy.svg'
import cupcakeSvgUrl from '../drawings/sweets/cupcake.svg'
import pieSvgUrl from '../drawings/sweets/pie.svg'
import chocolateSvgUrl from '../drawings/sweets/chocolate.svg'
import ballSvgUrl from '../drawings/toys/ball.svg'
import teddySvgUrl from '../drawings/toys/teddy.svg'
import blocksSvgUrl from '../drawings/toys/blocks.svg'
import carToySvgUrl from '../drawings/toys/car-toy.svg'
import dollSvgUrl from '../drawings/toys/doll.svg'
import trainToySvgUrl from '../drawings/toys/train-toy.svg'
import drumSvgUrl from '../drawings/toys/drum.svg'
import kiteSvgUrl from '../drawings/toys/kite.svg'

import { getDrawingsForCategory } from './catalog'

export const SVG_BY_ID: Record<string, string> = {
  'animals-cat': catSvgUrl,
  'animals-dog': dogSvgUrl,
  'animals-rabbit': rabbitSvgUrl,
  'animals-bird': birdSvgUrl,
  'animals-fish': fishSvgUrl,
  'animals-turtle': turtleSvgUrl,
  'animals-elephant': elephantSvgUrl,
  'animals-lion': lionSvgUrl,
  'vehicles-car': carSvgUrl,
  'vehicles-bus': busSvgUrl,
  'vehicles-bike': bikeSvgUrl,
  'vehicles-plane': planeSvgUrl,
  'vehicles-boat': boatSvgUrl,
  'vehicles-train': trainSvgUrl,
  'vehicles-truck': truckSvgUrl,
  'vehicles-rocket': rocketSvgUrl,
  'fruits-apple': appleSvgUrl,
  'fruits-banana': bananaSvgUrl,
  'fruits-orange': orangeSvgUrl,
  'fruits-strawberry': strawberrySvgUrl,
  'fruits-grape': grapeSvgUrl,
  'fruits-pear': pearSvgUrl,
  'fruits-watermelon': watermelonSvgUrl,
  'fruits-kiwi': kiwiSvgUrl,
  'nature-tree': treeSvgUrl,
  'nature-flower': flowerSvgUrl,
  'nature-sun': sunSvgUrl,
  'nature-moon': moonSvgUrl,
  'nature-cloud': cloudSvgUrl,
  'nature-rainbow': rainbowSvgUrl,
  'nature-leaf': leafSvgUrl,
  'nature-mountain': mountainSvgUrl,
  'dinosaurs-t-rex': tRexSvgUrl,
  'dinosaurs-triceratops': triceratopsSvgUrl,
  'dinosaurs-stegosaurus': stegosaurusSvgUrl,
  'dinosaurs-brachiosaurus': brachiosaurusSvgUrl,
  'dinosaurs-velociraptor': velociraptorSvgUrl,
  'dinosaurs-pterodactyl': pterodactylSvgUrl,
  'dinosaurs-spinosaurus': spinosaurusSvgUrl,
  'dinosaurs-ankylosaurus': ankylosaurusSvgUrl,
  'ocean-whale': whaleSvgUrl,
  'ocean-shark': sharkSvgUrl,
  'ocean-dolphin': dolphinSvgUrl,
  'ocean-octopus': octopusSvgUrl,
  'ocean-crab': crabSvgUrl,
  'ocean-seahorse': seahorseSvgUrl,
  'ocean-jellyfish': jellyfishSvgUrl,
  'ocean-starfish': starfishSvgUrl,
  'space-planet': planetSvgUrl,
  'space-star': starSvgUrl,
  'space-astronaut': astronautSvgUrl,
  'space-alien': alienSvgUrl,
  'space-ufo': ufoSvgUrl,
  'space-comet': cometSvgUrl,
  'space-telescope': telescopeSvgUrl,
  'space-satellite': satelliteSvgUrl,
  'farm-cow': cowSvgUrl,
  'farm-pig': pigSvgUrl,
  'farm-sheep': sheepSvgUrl,
  'farm-horse': horseSvgUrl,
  'farm-chicken': chickenSvgUrl,
  'farm-duck': duckSvgUrl,
  'farm-goat': goatSvgUrl,
  'farm-donkey': donkeySvgUrl,
  'sweets-cake': cakeSvgUrl,
  'sweets-icecream': icecreamSvgUrl,
  'sweets-donut': donutSvgUrl,
  'sweets-cookie': cookieSvgUrl,
  'sweets-candy': candySvgUrl,
  'sweets-cupcake': cupcakeSvgUrl,
  'sweets-pie': pieSvgUrl,
  'sweets-chocolate': chocolateSvgUrl,
  'toys-ball': ballSvgUrl,
  'toys-teddy': teddySvgUrl,
  'toys-blocks': blocksSvgUrl,
  'toys-car-toy': carToySvgUrl,
  'toys-doll': dollSvgUrl,
  'toys-train-toy': trainToySvgUrl,
  'toys-drum': drumSvgUrl,
  'toys-kite': kiteSvgUrl,
}

export function getDrawingSvgUrl(drawingId: string): string | undefined {
  return SVG_BY_ID[drawingId]
}

/** Representative preview for a category: its first ready drawing's SVG. */
export function getCategoryPreviewUrl(categoryId: string): string | undefined {
  const first = getDrawingsForCategory(categoryId)[0]
  return first ? getDrawingSvgUrl(first.id) : undefined
}
