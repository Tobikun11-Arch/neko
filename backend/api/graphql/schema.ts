import {buildSchema} from 'graphql';
import {animalService} from '../services/animal.service';
import {ApiError} from '../utils/error';
import {ANIMAL_TYPES, AnimalType} from '../models/Animal.model';

/**
 * Public GraphQL API (read-only), used by the homepage and animal pages.
 * The client asks for exactly the fields it shows, e.g.
 *   { animals(type: "cat") { id name photo status } }
 * Shelter dashboards keep using the REST API.
 */
export const schema = buildSchema(`
  "A rescued animal that is in recovery or available for adoption"
  type Animal {
    id: ID!
    name: String!
    "cat or dog"
    type: String!
    breed: String
    "male, female or unknown"
    sex: String!
    estimatedAge: String
    rescueStory: String
    rescueBarangay: String
    rescueLat: Float
    rescueLng: Float
    "ISO date"
    rescuedOn: String!
    "Photo URL (Cloudinary)"
    photo: String
    "in_recovery or available"
    status: String!
    "Vaccines on record (only filled for a single animal)"
    vaccines: [String!]!
  }

  type Query {
    "Animals currently at the shelter, newest first"
    animals(type: String): [Animal!]!
    "One animal; null when not found or already adopted"
    animal(id: ID!): Animal
  }
`);

const toGraph = <T extends {rescuedOn: Date | string}>(a: T) => ({
  ...a,
  rescuedOn: new Date(a.rescuedOn).toISOString()
});

export const rootValue = {
  animals: async ({type}: {type?: string}) => {
    const filter = ANIMAL_TYPES.includes(type as AnimalType) ? (type as AnimalType) : undefined;
    return (await animalService.listPublic({type: filter})).map(toGraph);
  },
  animal: async ({id}: {id: string}) => {
    try {
      return toGraph(await animalService.publicDetail(id));
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 404) return null;
      throw err;
    }
  }
};
