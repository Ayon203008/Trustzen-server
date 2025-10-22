const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const express = require('express')
const app = express()
const cors = require('cors')
const port = 3000

//const uri =
// set here your mongodb uri

const uri = "mongodb+srv://trustzen:EN3So7vbOKg94Znr@cluster0.gdkg7rw.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"


// middleware

app.use(cors())
app.use(express.json())



const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
async function run() {
  try {

    await client.connect();




    // get all the services here
    app.get('/services', async (req, res) => {
      try {
        const database = client.db("trustzen")
        const servicesColletion = database.collection("services")
        const services = await servicesColletion.find({}).toArray()
        res.status(200).json(services)

      }
      catch (error) {
        console.log(error)
        res.status(500).json({ error: "Internal Server Error" });
      }
    })


      app.post('/services', async (req, res) => {
      try {
        const database = client.db("trustzen")
        const servicesColletion = database.collection("services")

        const newService = req.body
        const result = await servicesColletion.insertOne(newService)


        res.status(201).json({
          message: "Service added successfully!",
          insertedId: result.insertedId,
        });
      }
      catch (error) {
        console.log(error)
        res.status(500).json({ error: "Internal Server Error" });
      }
    })


    // get the premium services for the landing page
    app.get('/premiumServices', async (req, res) => {
      try {
        const database = client.db("trustzen")
        const servicesColletion = database.collection("services")
        const services = await servicesColletion.find({}).limit(6).toArray()
        res.status(200).json(services)

      }
      catch (error) {
        console.log(error)
        res.status(500).json({ error: "Internal Server Error" });
      }
    })



    // get service by their id
    app.get('/services/:id', async (req, res) => {
      const database = client.db("trustzen")
      const servicesColletion = database.collection("services")
      const id = req.params.id
      const query = { _id: new ObjectId(id) }
      const result = await servicesColletion.findOne(query)
      res.send(result)
    })

    // post services in the backend by user



    app.post('/services', async (req, res) => {
      try {
        const database = client.db("trustzen")
        const servicesColletion = database.collection("services")

        const newService = req.body
        const result = await servicesColletion.insertOne(newService)


        res.status(201).json({
          message: "Service added successfully!",
          insertedId: result.insertedId,
        });
      }
      catch (error) {
        console.log(error)
        res.status(500).json({ error: "Internal Server Error" });
      }
    })





    // post the registration data in  the backend
    app.post('/register', async (req, res) => {
      try {
        const database = client.db("trustzen");
        const userCollection = database.collection("user");
        const newUser = req.body;

        // Insert into MongoDB
        const result = await userCollection.insertOne(newUser);

        res.status(201).json({
          message: "User registered successfully",
          insertedId: result.insertedId
        });
      } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });


  
    // get services by my email
    app.get('/myServices', async (req, res) => {
      try {
        const { email } = req.query;
        if (!email) return res.status(400).json({ error: "Email query is required" });

        const services = await client.db("trustzen").collection("services").find({ email }).toArray();
        res.status(200).json(services);
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });




    // ====== DELETE SERVICE ======
    app.delete('/services/:id', async (req, res) => {
      try {
        const { id } = req.params;
        const result = await client.db("trustzen").collection("services").deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 1) {
          res.status(200).json({ message: "Service deleted successfully" });
        } else {
          res.status(404).json({ error: "Service not found" });
        }
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });




    // ====== UPDATE SERVICE ======
    app.put('/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updatedService = { ...req.body };

    // Remove _id if present
    delete updatedService._id;

    const result = await client.db("trustzen").collection("services").updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedService }
    );

    if (result.modifiedCount === 1) {
      res.status(200).json({ message: "Service updated successfully" });
    } else {
      res.status(404).json({ error: "Service not found or no changes made" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});




// ====== ADD BOOKMARK ======
app.post('/bookmarks', async (req, res) => {
  try {
    const { serviceId, userEmail } = req.body;
    if (!serviceId || !userEmail) return res.status(400).json({ error: "All fields are required" });

    const bookmarksCollection = client.db("trustzen").collection("bookmarks");
    
    const exists = await bookmarksCollection.findOne({ serviceId: new ObjectId(serviceId), userEmail });
    if (exists) return res.status(400).json({ message: "Already bookmarked" });

    const result = await bookmarksCollection.insertOne({
      serviceId: new ObjectId(serviceId),
      userEmail,
      createdAt: new Date()
    });

    res.status(201).json({ message: "Bookmarked successfully", bookmarkId: result.insertedId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});



// ====== GET BOOKMARKS BY USER ======
app.get('/bookmarks/:userEmail', async (req, res) => {
  try {
    const { userEmail } = req.params;
    const bookmarksCollection = client.db("trustzen").collection("bookmarks");

    const bookmarks = await bookmarksCollection.find({ userEmail }).toArray();

    // Populate service details
    const servicesCollection = client.db("trustzen").collection("services");
    const detailedBookmarks = await Promise.all(
      bookmarks.map(async (b) => {
        const service = await servicesCollection.findOne({ _id: new ObjectId(b.serviceId) });
        return { ...b, serviceId: service };
      })
    );

    res.status(200).json(detailedBookmarks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});



// ====== DELETE BOOKMARK ======
app.delete('/bookmarks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const bookmarksCollection = client.db("trustzen").collection("bookmarks");

    const result = await bookmarksCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 1) res.status(200).json({ message: "Bookmark removed" });
    else res.status(404).json({ error: "Bookmark not found" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});




    app.post("/reviews", async (req, res) => {
      try {
          const db = client.db("trustzen");
           const reviewsCollection = db.collection("reviews");
        const { serviceId, user, comment,serviceTitle, rating, userEmail } = req.body;

        if (!serviceId || !user || !comment || !rating || !userEmail) {
          return res.status(400).json({ message: "All fields are required!" });
        }

        // Check if user already reviewed this service
        const existingReview = await reviewsCollection.findOne({ serviceId, userEmail });
        if (existingReview) {
          return res.status(400).json({ message: "You have already reviewed this service!" });
        }

        const reviewDoc = {
          serviceId,
          serviceTitle,
          user,
          userEmail,
          comment,
          rating,
          date: new Date(),
        };

        const result = await reviewsCollection.insertOne(reviewDoc);
        res.status(201).json(result);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to post review" });
      }
    });

    // --------------------------
    // GET reviews by serviceId
    // --------------------------
    app.get("/reviews", async (req, res) => {
      try {
          const db = client.db("trustzen");
    const reviewsCollection = db.collection("reviews");
        const { serviceId, userEmail } = req.query;

        let query = {};
        if (serviceId) query.serviceId = serviceId;
        if (userEmail) query.userEmail = userEmail;

        const reviews = await reviewsCollection
          .find(query)
          .sort({ date: -1 })
          .toArray();

        res.json(reviews);
      } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch reviews" });
      }
    });



    app.put("/reviews/:id", async (req, res) => {
  try {
       const db = client.db("trustzen");
    const reviewsCollection = db.collection("reviews");
    const reviewId = req.params.id;
    const { comment, rating } = req.body;

    if (!comment || !rating) {
      return res.status(400).json({ message: "Comment and rating are required!" });
    }

    const result = await reviewsCollection.updateOne(
      { _id: new ObjectId(reviewId) },
      { $set: { comment, rating, date: new Date() } }
    );

    if (result.modifiedCount === 1) {
      res.json({ message: "Review updated successfully!" });
    } else {
      res.status(404).json({ message: "Review not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update review" });
  }
});



app.delete("/reviews/:id", async (req, res) => {
  try {
       const db = client.db("trustzen");
    const reviewsCollection = db.collection("reviews");
    const reviewId = req.params.id;
    const result = await reviewsCollection.deleteOne({ _id: new ObjectId(reviewId) });

    if (result.deletedCount === 1) {
      res.json({ message: "Review deleted successfully!" });
    } else {
      res.status(404).json({ message: "Review not found" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete review" });
  }
});





    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {

  }
}
run().catch(console.dir);



app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
